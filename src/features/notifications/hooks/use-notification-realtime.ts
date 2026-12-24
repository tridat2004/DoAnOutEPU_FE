import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { getNotificationSocket } from '../../../lib/socket'
import { getMeApi } from '../../auth/api/auth.api'
import type {
  NotificationItem,
  NotificationListResponse,
  UnreadCountResponse,
} from '../api/notifications.api'

type NotificationQueryParams = {
  page?: number
  limit?: number
  isRead?: boolean
  type?: string
}

export function useNotificationRealtime() {
  const queryClient = useQueryClient()

  useEffect(() => {
    const socket = getNotificationSocket()

    if (!socket.connected) {
      socket.connect()
    }

    function setUnreadCount(unreadCount: number) {
      queryClient.setQueryData<UnreadCountResponse>(
        ['notifications-unread-count'],
        (old) => {
          if (old) {
            return {
              ...old,
              data: {
                ...old.data,
                unreadCount,
              },
            }
          }

          return {
            status_code: 200,
            message: 'Fetched unread notification count successfully',
            error: null,
            data: { unreadCount },
          }
        },
      )
    }

    function upsertNotification(notification: NotificationItem) {
      const queries = queryClient.getQueriesData<NotificationListResponse>({
        queryKey: ['notifications'],
      })

      queries.forEach(([queryKey, old]) => {
        if (!old) return

        const key = queryKey as [string, NotificationQueryParams | undefined]
        const params = key[1]

        if ((params?.page ?? 1) !== 1) return
        if (params?.type && params.type !== notification.type) return

        const existed = old.data.items.some((item) => item.id === notification.id)
        const filtered = old.data.items.filter((item) => item.id !== notification.id)

        const shouldInclude =
          params?.isRead === true
            ? notification.isRead === true
            : params?.isRead === false
              ? notification.isRead === false
              : true

        const nextItems = shouldInclude
          ? [notification, ...filtered].slice(0, old.data.pagination.limit)
          : filtered

        let nextTotal = old.data.pagination.total
        if (!existed && shouldInclude) nextTotal += 1
        if (existed && !shouldInclude) nextTotal = Math.max(0, nextTotal - 1)

        queryClient.setQueryData<NotificationListResponse>(queryKey, {
          ...old,
          data: {
            ...old.data,
            items: nextItems,
            pagination: {
              ...old.data.pagination,
              total: nextTotal,
              totalPage: Math.max(
                1,
                Math.ceil(nextTotal / old.data.pagination.limit),
              ),
            },
          },
        })
      })
    }

    function removeNotification(notificationId: string) {
      const queries = queryClient.getQueriesData<NotificationListResponse>({
        queryKey: ['notifications'],
      })

      queries.forEach(([queryKey, old]) => {
        if (!old) return

        const existed = old.data.items.some((item) => item.id === notificationId)
        if (!existed) return

        const removedItem = old.data.items.find((item) => item.id === notificationId)
        const nextItems = old.data.items.filter((item) => item.id !== notificationId)
        const nextTotal = Math.max(0, old.data.pagination.total - 1)

        queryClient.setQueryData<NotificationListResponse>(queryKey, {
          ...old,
          data: {
            ...old.data,
            items: nextItems,
            pagination: {
              ...old.data.pagination,
              total: nextTotal,
              totalPage: Math.max(
                1,
                Math.ceil(nextTotal / old.data.pagination.limit),
              ),
            },
          },
        })

        if (removedItem && removedItem.isRead === false) {
          queryClient.setQueryData<UnreadCountResponse>(
            ['notifications-unread-count'],
            (prev) => {
              if (!prev) return prev
              return {
                ...prev,
                data: {
                  ...prev.data,
                  unreadCount: Math.max(0, prev.data.unreadCount - 1),
                },
              }
            },
          )
        }
      })
    }

    function markAllAsReadInCache() {
      const queries = queryClient.getQueriesData<NotificationListResponse>({
        queryKey: ['notifications'],
      })

      const now = new Date().toISOString()

      queries.forEach(([queryKey, old]) => {
        if (!old) return

        const key = queryKey as [string, NotificationQueryParams | undefined]
        const params = key[1]

        if (params?.isRead === false) {
          queryClient.setQueryData<NotificationListResponse>(queryKey, {
            ...old,
            data: {
              ...old.data,
              items: [],
              pagination: {
                ...old.data.pagination,
                total: 0,
                totalPage: 1,
              },
            },
          })
          return
        }

        if (params?.isRead === true) {
          queryClient.invalidateQueries({ queryKey: ['notifications', params] })
          return
        }

        queryClient.setQueryData<NotificationListResponse>(queryKey, {
          ...old,
          data: {
            ...old.data,
            items: old.data.items.map((item) => ({
              ...item,
              isRead: true,
              readAt: item.readAt ?? now,
            })),
          },
        })
      })

      setUnreadCount(0)
    }

    function handleConnected(payload: { userId: string; message: string }) {
      console.log('Notification socket connected:', payload)
    }

    function handleNewNotification(payload: NotificationItem) {
      upsertNotification(payload)
    }

    function handleUnreadCount(payload: { unreadCount: number }) {
      setUnreadCount(payload.unreadCount)
    }

    function handleUpdateNotification(payload: NotificationItem) {
      upsertNotification(payload)
    }

    function handleDeletedNotification(payload: { id: string }) {
      removeNotification(payload.id)
    }

    function handleReadAll() {
      markAllAsReadInCache()
    }

    // The server refuses a socket whose access token has expired, and socket.io does not retry after that.
    // Any API call renews the token, so renew once and connect again; stop if that fails (signed out).
    let retryTimer: ReturnType<typeof setTimeout> | undefined
    function handleDisconnect(reason: string) {
      if (reason !== 'io server disconnect') return
      clearTimeout(retryTimer)
      retryTimer = setTimeout(() => {
        getMeApi().then(() => { if (!disposed) socket.connect() }, () => undefined)
      }, 5000)
    }
    let disposed = false

    socket.on('disconnect', handleDisconnect)
    socket.on('notification:connected', handleConnected)
    socket.on('notification:new', handleNewNotification)
    socket.on('notification:unreadCount', handleUnreadCount)
    socket.on('notification:update', handleUpdateNotification)
    socket.on('notification:deleted', handleDeletedNotification)
    socket.on('notification:read-all', handleReadAll)

    return () => {
      disposed = true
      clearTimeout(retryTimer)
      socket.off('disconnect', handleDisconnect)
      // The socket belongs to the signed-in user; the next one must open their own.
      socket.disconnect()
      socket.off('notification:connected', handleConnected)
      socket.off('notification:new', handleNewNotification)
      socket.off('notification:unreadCount', handleUnreadCount)
      socket.off('notification:update', handleUpdateNotification)
      socket.off('notification:deleted', handleDeletedNotification)
      socket.off('notification:read-all', handleReadAll)
    }
  }, [queryClient])
}
