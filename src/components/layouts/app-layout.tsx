import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  Bell,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Waypoints,
  Plus,
  Settings,
  Sparkles,
  Trash2,
  KeyRound,
  User,
  UserCog,
  Users,
} from 'lucide-react'

import { logoutApi } from '../../features/auth/api/auth.api'
import { useAuthStore } from '../../features/auth/store/auth-store'
import { ChangePasswordDialog } from '../../features/auth/components/change-password-dialog'
import { CreateProjectModal } from '../../features/projects/components/create-project-modal'
import { NotificationDropdown } from '../../features/notifications/components/notification-dropdown'
import { useNotificationRealtime } from '../../features/notifications/hooks/use-notification-realtime'
import { useUnreadNotificationCount } from '../../features/notifications/hooks/use-notifications'

const SECTION_TITLES: Record<string, string> = {
  '/hub/workspace-boards': 'Projects',
  '/hub/members': 'People',
  '/hub/activity': 'Activity',
  '/hub/profile-display': 'Profile',
  '/admin/users': 'Users',
  '/admin/skills': 'Skill catalog',
  '/admin/projects/trash': 'Deleted projects',
}

export function AppLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const sectionTitle = pathname.startsWith('/projects/') ? 'Project workspace' : SECTION_TITLES[pathname] ?? 'Projects'
  const user = useAuthStore((state) => state.user)
  const clearAuth = useAuthStore((state) => state.clearAuth)

  const [openAccountMenu, setOpenAccountMenu] = useState(false)
  const [openCreateProject, setOpenCreateProject] = useState(false)
  const [openChangePassword, setOpenChangePassword] = useState(false)
  const [openNotifications, setOpenNotifications] = useState(false)

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.matchMedia('(max-width: 639px)').matches)

  useEffect(() => {
    const smallScreen = window.matchMedia('(max-width: 639px)')
    const collapseOnSmallScreen = () => { if (smallScreen.matches) setSidebarCollapsed(true) }
    smallScreen.addEventListener('change', collapseOnSmallScreen)
    return () => smallScreen.removeEventListener('change', collapseOnSmallScreen)
  }, [])

  const menuRef = useRef<HTMLDivElement | null>(null)
  const notificationsRef = useRef<HTMLDivElement | null>(null)

  const { data: unreadCountData } = useUnreadNotificationCount()
  const unreadCount = unreadCountData?.data?.unreadCount ?? 0

  useNotificationRealtime()

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node

      if (menuRef.current && !menuRef.current.contains(target)) {
        setOpenAccountMenu(false)
      }

      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setOpenNotifications(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  async function handleLogout() {
    try {
      await logoutApi()
    } catch {
      //
    } finally {
      clearAuth()
      navigate('/login', { replace: true })
    }
  }

  const avatarText = useMemo(() => {
    const base = user?.fullName?.trim() || user?.username || 'U'
    return base.charAt(0).toUpperCase()
  }, [user])

  return (
    <div className="h-dvh w-full min-w-0 overflow-hidden bg-[#f4f7f7] text-slate-900">
      <div
        className="grid h-full min-h-0 w-full min-w-0"
        style={{
          gridTemplateColumns: sidebarCollapsed ? '72px minmax(0,1fr)' : '232px minmax(0,1fr)',
        }}
      >
        <aside className="relative min-h-0 border-r border-slate-800 bg-[#142b31]">
          <div className="flex h-full flex-col px-3 py-6">
            <div className="flex items-center justify-between gap-3">
              <Link
                to="/hub/workspace-boards"
                className={`flex min-w-0 items-center gap-3 ${sidebarCollapsed ? 'w-full justify-center' : ''
                  }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-300 text-slate-900">
                  <Waypoints size={24} />
                </div>

                {!sidebarCollapsed && (
                  <p className="truncate text-xl font-semibold tracking-tight text-white">
                    TaskPilot
                  </p>
                )}
              </Link>

              {sidebarCollapsed ? (
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(false)}
                  className="absolute -right-3.5 top-[22px] flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 shadow-sm transition hover:border-blue-300 hover:text-blue-600 hover:shadow-md"
                  title="Expand sidebar"
                >
                  <ChevronRight size={14} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(true)}
                  className="absolute -right-3.5 top-[22px] flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 shadow-sm transition hover:border-blue-300 hover:text-blue-600 hover:shadow-md"
                  title="Collapse sidebar"
                >
                  <ChevronLeft size={14} />
                </button>
              )}
            </div>

            <nav className="mt-10 space-y-2">
              <SidebarLink to="/hub/workspace-boards" label="Projects" icon={<ClipboardList size={18} />} collapsed={sidebarCollapsed} />
              <SidebarLink to="/hub/members" label="People" icon={<Users size={18} />} collapsed={sidebarCollapsed} />
              {user?.systemRole === 'ADMIN' && <SidebarLink to="/hub/activity" label="Activity" icon={<Activity size={18} />} collapsed={sidebarCollapsed} />}
              <SidebarLink to="/hub/profile-display" label="Profile" icon={<Settings size={18} />} collapsed={sidebarCollapsed} />
            </nav>
            {user?.systemRole === 'ADMIN' && (
              <div className="mt-auto pt-8">
                <SidebarLink to="/admin/users" label="Users" icon={<UserCog size={18} />} collapsed={sidebarCollapsed} />
                <SidebarLink to="/admin/skills" label="Skill catalog" icon={<Sparkles size={18} />} collapsed={sidebarCollapsed} />
                <SidebarLink to="/admin/projects/trash" label="Deleted projects" icon={<Trash2 size={18} />} collapsed={sidebarCollapsed} />
              </div>
            )}
          </div>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-col">
          <header className="relative z-30 w-full min-w-0 shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="relative mx-auto flex w-full min-w-0 max-w-[1680px] items-center gap-3 px-4 py-3 sm:px-7">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="hidden text-xs font-medium uppercase tracking-[0.15em] text-slate-500 sm:block">Workspace</p>
                  <h1 className="truncate text-sm font-semibold text-slate-800 sm:text-base">{sectionTitle}</h1>
                </div>
                <button
                  aria-label="Create project"
                  onClick={() => setOpenCreateProject(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  <Plus size={15} />
                  <span className="hidden sm:inline">New project</span>
                </button>
              </div>

              <div className="ml-auto flex shrink-0 items-center gap-2">
                <div className="relative" ref={notificationsRef}>
                  <button
                    aria-label="Notifications"
                    onClick={() => setOpenNotifications((prev) => !prev)}
                    className="relative rounded-full p-2 text-slate-500 transition hover:bg-slate-100"
                  >
                    <Bell size={18} />
                    {unreadCount > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 flex min-h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {openNotifications && (
                    <NotificationDropdown onClose={() => setOpenNotifications(false)} />
                  )}
                </div>

                <div className="relative" ref={menuRef}>
                  <button
                    aria-label="Account menu"
                    onClick={() => setOpenAccountMenu((prev) => !prev)}
                    className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-emerald-500 bg-white text-sm font-bold text-emerald-700"
                  >
                    {avatarText}
                  </button>

                  {openAccountMenu && (
                    <div className="absolute right-0 top-12 w-[280px] rounded-2xl border border-slate-200 bg-white py-2 shadow-2xl">
                      <div className="px-4 pb-3 pt-2">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-base font-bold text-emerald-700">
                            {avatarText}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {user?.fullName || user?.username}
                            </p>
                            <p className="truncate text-xs text-slate-500">{user?.email}</p>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-slate-100 px-2 py-1">
                        <AccountMenuLink to="/hub/profile-display" label="Profile" icon={<User size={16} />} onClick={() => setOpenAccountMenu(false)} />
                        {user?.systemRole === 'ADMIN' && <AccountMenuLink to="/hub/activity" label="Activity" icon={<Activity size={16} />} onClick={() => setOpenAccountMenu(false)} />}
                      </div>
                      <div className="border-t border-slate-100 px-2 py-1">
                        <button
                          type="button"
                          onClick={() => { setOpenAccountMenu(false); setOpenChangePassword(true) }}
                          className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <KeyRound size={16} /> Change password
                        </button>
                        <button
                          onClick={handleLogout}
                          className="flex w-full items-center rounded-xl px-2 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Log out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>

          <main className="workspace-canvas min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-5 sm:px-7 sm:py-7 [scrollbar-gutter:stable]">
            <div className="min-w-0">
              <Outlet />
            </div>
          </main>
        </div>
      </div>

      {openChangePassword && <ChangePasswordDialog onClose={() => setOpenChangePassword(false)} />}
      <CreateProjectModal open={openCreateProject} onClose={() => setOpenCreateProject(false)} />
    </div>
  )
}

function SidebarLink({
  to,
  label,
  icon,
  collapsed = false,
}: {
  to: string
  label: string
  icon: React.ReactNode
  collapsed?: boolean
}) {
  const { pathname } = useLocation()
  const isProjectBoard = to === '/hub/workspace-boards' && pathname.startsWith('/projects/')
  return (
    <NavLink
      to={to}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition ${isActive || isProjectBoard ? 'bg-white/10 text-teal-200 ring-1 ring-inset ring-white/10' : 'text-slate-300 hover:bg-white/5 hover:text-white'
        } ${collapsed ? 'justify-center px-0' : ''}`
      }
    >
      {icon}
      {!collapsed && <span>{label}</span>}
    </NavLink>
  )
}

function AccountMenuLink({
  to,
  label,
  icon,
  onClick,
}: {
  to: string
  label: string
  icon?: React.ReactNode
  onClick?: () => void
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
    >
      {icon && (
        <span className="flex w-5 shrink-0 items-center justify-center text-slate-500">
          {icon}
        </span>
      )}
      {label}
    </Link>
  )
}
