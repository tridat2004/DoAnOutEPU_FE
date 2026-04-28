import { useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { NotificationDropdown } from './notification-dropdown'
import { useUnreadNotificationCount } from '../hooks/use-notifications'
import { useNotificationRealtime } from '../hooks/use-notification-realtime'

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement | null>(null)

  const { data } = useUnreadNotificationCount()
  const unreadCount = data?.data?.unreadCount ?? 0

  useNotificationRealtime()

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && <NotificationDropdown onClose={() => setOpen(false)} />}
    </div>
  )
}