import { api } from '../../../lib/axios'

export type NotificationItem = {
    id: string
    type: string
    title: string
    message: string
    relatedUrl?: string | null
    metadataJson?: Record<string, unknown> | null
    isRead: boolean
    readAt?: string | null
    createdAt: string
    updatedAt?: string
}

export type NotificationListResponse = {
    status_code: number
    message: string
    error: string | null
    data: {
        items: NotificationItem[]
        pagination: {
            page: number
            limit: number
            total: number
            totalPage: number
        }
    }
}

export type UnreadCountResponse = {
    status_code: number
    message: string
    error: string | null
    data: {
        unreadCount: number
    }
}

export async function getNotificationsApi(params?: {
    page?: number
    limit?: number
    isRead?: boolean
    type?: string
}) {
    const response = await api.get<NotificationListResponse>('/notifications', {
        params,
    })
    return response.data
}

export async function getUnreadCountApi() {
    const response = await api.get<UnreadCountResponse>(
        '/notifications/unread-count',
    )
    return response.data
}

export async function markNotificationAsReadApi(notificationId: string) {
    const response = await api.patch(`/notifications/${notificationId}/read`)
    return response.data
}

export async function markAllNotificationsAsReadApi() {
    const response = await api.patch('/notifications/read-all')
    return response.data
}

export async function deleteNotificationApi(notificationId: string) {
    const response = await api.delete(`/notifications/${notificationId}`)
    return response.data
}