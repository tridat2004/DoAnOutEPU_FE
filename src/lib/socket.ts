import { io, Socket } from 'socket.io-client'

let notificationSocket: Socket | null = null

function getSocketBaseUrl() {
  const raw =
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    'http://localhost:3000/api/v1'

  return raw.replace(/\/api\/v1\/?$/, '').replace(/\/$/, '')
}

export function getNotificationSocket() {
  if (!notificationSocket) {
    notificationSocket = io(`${getSocketBaseUrl()}/notifications`, {
      withCredentials: true,
      autoConnect: false,
      transports: ['websocket'],
    })
  }

  return notificationSocket
}