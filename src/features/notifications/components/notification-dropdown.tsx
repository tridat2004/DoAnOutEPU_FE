import { useAuthStore } from '../../auth/store/auth-store'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, CheckCheck, Trash2 } from 'lucide-react'
import {
  useDeleteNotification,
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
  useMyNotifications,
} from '../hooks/use-notifications'

type NotificationDropdownProps = {
  onClose?: () => void
}

export function NotificationDropdown({
  onClose,
}: NotificationDropdownProps) {
  const navigate = useNavigate()
  const isAdmin = useAuthStore((state) => state.user?.systemRole === 'ADMIN') // the activity page is for admins
  const [tab, setTab] = useState<'all' | 'unread' | 'read'>('all')

  const queryParams = useMemo(() => {
    if (tab === 'unread') return { page: 1, limit: 8, isRead: false }
    if (tab === 'read') return { page: 1, limit: 8, isRead: true }
    return { page: 1, limit: 8 }
  }, [tab])

  const { data, isLoading, isError } = useMyNotifications(queryParams, true)
  const markAsReadMutation = useMarkNotificationAsRead()
  const markAllMutation = useMarkAllNotificationsAsRead()
  const deleteMutation = useDeleteNotification()

  const items = data?.data?.items || []

  async function handleOpenNotification(item: {
    id: string
    relatedUrl?: string | null
    isRead: boolean
  }) {
    try {
      if (!item.isRead) {
        await markAsReadMutation.mutateAsync(item.id)
      }

      onClose?.()

      if (item.relatedUrl) {
        navigate(item.relatedUrl)
      }
    } catch {
      //
    }
  }

  return (
    <div className="absolute right-0 top-12 z-50 w-[390px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
      <div className="border-b border-slate-200 px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bell size={18} className="text-slate-700" />
            <p className="text-lg font-semibold text-slate-900">Notifications</p>
          </div>

          <button
            type="button"
            onClick={() => markAllMutation.mutate()}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"
          >
            <CheckCheck size={16} />
            Mark all as read
          </button>
        </div>

        <div className="mt-4 flex gap-2">
          <FilterTab
            active={tab === 'all'}
            label="All"
            onClick={() => setTab('all')}
          />
          <FilterTab
            active={tab === 'unread'}
            label="Unread"
            onClick={() => setTab('unread')}
          />
          <FilterTab
            active={tab === 'read'}
            label="Read"
            onClick={() => setTab('read')}
          />
        </div>
      </div>

      <div className="max-h-[420px] overflow-y-auto">
        {isLoading && (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-20 animate-pulse rounded-2xl bg-slate-100"
              />
            ))}
          </div>
        )}

        {isError && (
          <div className="p-4 text-sm text-red-600">
            Failed to load notifications.
          </div>
        )}

        {!isLoading && !isError && items.length === 0 && (
          <div className="p-6 text-sm text-slate-500">
            No notifications yet.
          </div>
        )}

        {!isLoading && !isError && items.length > 0 && (
          <div className="divide-y divide-slate-100">
            {items.map((item) => (
              <div
                key={item.id}
                className={`group relative px-4 py-4 transition hover:bg-slate-50 ${
                  !item.isRead ? 'bg-blue-50/40' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleOpenNotification(item)}
                  className="block w-full text-left"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                      <Bell size={16} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-semibold text-slate-900">{item.title}</p>
                        {!item.isRead && (
                          <span className="mt-1 h-2.5 w-2.5 rounded-full bg-blue-600" />
                        )}
                      </div>

                      <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-600">
                        {item.message}
                      </p>

                      <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
                        <span>{formatTimeAgo(item.createdAt)}</span>

                        {item.relatedUrl && (
                          <span className="font-medium text-blue-700">
                            View details
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    deleteMutation.mutate(item.id)
                  }}
                  className="absolute right-3 top-3 rounded-lg p-2 text-slate-400 opacity-0 transition hover:bg-slate-200 hover:text-slate-700 group-hover:opacity-100"
                  title="Delete"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-between gap-3 border-t border-slate-200 px-4 py-3">
        <Link to="/hub/profile-display#notifications" onClick={onClose} className="text-sm font-medium text-blue-700 hover:underline">Notification settings</Link>
        {isAdmin && <Link
          to="/hub/activity"
          onClick={onClose}
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          View all activity
        </Link>}
      </div>
    </div>
  )
}

function FilterTab({
  active,
  label,
  onClick,
}: {
  active: boolean
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
        active
          ? 'bg-blue-600 text-white'
          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
      }`}
    >
      {label}
    </button>
  )
}

function formatTimeAgo(value: string) {
  const now = new Date().getTime()
  const time = new Date(value).getTime()
  const diffMs = now - time

  const minutes = Math.floor(diffMs / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} minutes ago`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hours ago`

  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} days ago`

  return new Date(value).toLocaleDateString()
}
