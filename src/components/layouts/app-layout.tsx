import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Activity,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FlaskConical,
  HelpCircle,
  Home,
  LayoutGrid,
  Plus,
  Search,
  Settings,
  Trash2,
  User,
  Users,
  UserPlus,
  ArrowUpCircle,
} from 'lucide-react'

import { logoutApi } from '../../features/auth/api/auth.api'
import { useAuthStore } from '../../features/auth/store/auth-store'
import { CreateBoardModal } from '../../features/projects/components/create-project-modal'
import { InviteWorkspaceMemberModal } from '../../features/hub/components/invite-workspace-member-modal'
import { NotificationDropdown } from '../../features/notifications/components/notification-dropdown'
import { useNotificationRealtime } from '../../features/notifications/hooks/use-notification-realtime'
import { useUnreadNotificationCount } from '../../features/notifications/hooks/use-notifications'

export function AppLayout() {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const clearAuth = useAuthStore((state) => state.clearAuth)

  const [openInviteWorkspaceModal, setOpenInviteWorkspaceModal] = useState(false)
  const [openAccountMenu, setOpenAccountMenu] = useState(false)
  const [openCreateBoard, setOpenCreateBoard] = useState(false)
  const [openNotifications, setOpenNotifications] = useState(false)

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [workspaceExpanded, setWorkspaceExpanded] = useState(true)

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
    <div className="min-h-screen bg-[#f8f9fb] text-slate-900">
      <div
        className="grid min-h-screen"
        style={{
          gridTemplateColumns: sidebarCollapsed ? '72px minmax(0,1fr)' : '244px minmax(0,1fr)',
        }}
      >
        <aside className="relative border-r border-slate-200 bg-white">
          <div className="flex h-full flex-col px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <Link
                to="/hub/home"
                className={`flex min-w-0 items-center gap-3 ${sidebarCollapsed ? 'w-full justify-center' : ''
                  }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                  <LayoutGrid size={20} />
                </div>

                {!sidebarCollapsed && (
                  <p className="truncate text-[20px] font-semibold tracking-tight text-slate-900">
                    Trello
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

            <nav className="mt-8 space-y-1">
              <SidebarLink
                to="/hub/workspace-boards"
                label="Boards"
                icon={<ClipboardList size={20} />}
                collapsed={sidebarCollapsed}
              />
              {user?.systemRole === 'ADMIN' && (
                <SidebarLink
                  to="/admin/projects/trash"
                  label="Project trash"
                  icon={<Trash2 size={20} />}
                  collapsed={sidebarCollapsed}
                />
              )}
              <SidebarLink
                to="/hub/home"
                label="Home"
                icon={<Home size={20} />}
                collapsed={sidebarCollapsed}
              />
            </nav>

            {!sidebarCollapsed && (
              <>
                <div className="mt-8">
                  <button
                    type="button"
                    onClick={() => setWorkspaceExpanded((prev) => !prev)}
                    className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-left text-[15px] font-semibold text-slate-500 transition hover:bg-slate-50"
                  >
                    <span>Workspace</span>
                    <ChevronDown
                      size={18}
                      className={`transition ${workspaceExpanded ? 'rotate-0' : '-rotate-90'}`}
                    />
                  </button>

                  {workspaceExpanded && (
                    <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-base font-bold text-white">
                          T
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-semibold text-slate-900">
                            Trello Workspace
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 space-y-1">
                        <WorkspaceRowWithAction
                          to="/hub/workspace-boards"
                          label="Boards"
                          icon={<ClipboardList size={18} />}
                          onNavigate={() => navigate('/hub/workspace-boards')}
                        />

                        <WorkspaceMembersRow
                          onOpenInvite={() => setOpenInviteWorkspaceModal(true)}
                          onGoMembers={() => navigate('/hub/members')}
                        />

                        <WorkspaceRowWithAction
                          to="/hub/workspace-settings"
                          label="Settings"
                          icon={<Settings size={18} />}
                          onNavigate={() => navigate('/hub/workspace-settings')}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-8 rounded-2xl border border-slate-200 bg-[#f8f7ff] p-4">
                  <p className="text-[17px] font-semibold text-slate-900">Try Trello Premium</p>
                  <p className="mt-2 text-[15px] leading-7 text-slate-600">
                    Get calendar, collapsible lists, unlimited boards, AI and more!
                  </p>
                  <button className="mt-4 text-[15px] font-semibold text-blue-700 hover:underline">
                    Start free trial
                  </button>
                </div>
              </>
            )}

            {sidebarCollapsed && (
              <div className="mt-8 space-y-2">
                <CollapsedIconButton
                  title="Workspace boards"
                  icon={<ClipboardList size={20} />}
                  onClick={() => navigate('/hub/workspace-boards')}
                />
                <CollapsedIconButton
                  title="Members"
                  icon={<Users size={20} />}
                  onClick={() => navigate('/hub/members')}
                />
                <CollapsedIconButton
                  title="Settings"
                  icon={<Settings size={20} />}
                  onClick={() => navigate('/hub/workspace-settings')}
                />
              </div>
            )}
          </div>
        </aside>

        <div className="min-w-0">
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="relative mx-auto flex max-w-[1680px] items-center px-6 py-3">
              <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-3">
                <div className="relative w-[480px]">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    placeholder="Search"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white"
                  />
                </div>

                <button
                  onClick={() => setOpenCreateBoard(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  <Plus size={15} />
                  Create
                </button>
              </div>

              <div className="ml-auto flex items-center gap-2">
                <div className="relative" ref={notificationsRef}>
                  <button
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

                <button className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100">
                  <HelpCircle size={18} />
                </button>

                <div className="relative" ref={menuRef}>
                  <button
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
                        <p className="px-2 pb-1 pt-2 text-xs font-semibold text-slate-400">
                          Personal settings
                        </p>
                        <AccountMenuLink
                          to="/hub/profile-display"
                          label="Profile & display"
                          icon={<User size={16} />}
                          onClick={() => setOpenAccountMenu(false)}
                        />
                        <AccountMenuLink
                          to="/hub/activity"
                          label="Activity"
                          icon={<Activity size={16} />}
                          onClick={() => setOpenAccountMenu(false)}
                        />
                        <AccountMenuLink
                          to="/hub/cards"
                          label="Cards"
                          icon={<CreditCard size={16} />}
                          onClick={() => setOpenAccountMenu(false)}
                        />
                        <AccountMenuLink
                          to="/hub/workspace-settings"
                          label="Settings"
                          icon={<Settings size={16} />}
                          onClick={() => setOpenAccountMenu(false)}
                        />
                        <AccountMenuLink
                          to="/hub/labs"
                          label="Labs"
                          icon={<FlaskConical size={16} />}
                          onClick={() => setOpenAccountMenu(false)}
                        />
                      </div>

                      <div className="border-t border-slate-100 px-2 py-1">
                        <p className="px-2 pb-1 pt-2 text-xs font-semibold text-slate-400">
                          Workspace
                        </p>
                        <div className="flex items-center gap-2.5 px-2 py-1.5">
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-gradient-to-br from-violet-500 to-indigo-600 text-[11px] font-bold text-white">
                            T
                          </div>
                          <span className="text-sm font-medium text-slate-700">
                            Trello Workspace
                          </span>
                        </div>
                        <AccountMenuLink
                          to="/hub/workspace-boards"
                          label="Boards"
                          icon={<ClipboardList size={16} />}
                          onClick={() => setOpenAccountMenu(false)}
                        />
                        <AccountMenuLink
                          to="/hub/members"
                          label="Members"
                          icon={<Users size={16} />}
                          onClick={() => setOpenAccountMenu(false)}
                        />
                        <AccountMenuLink
                          to="/hub/workspace-settings"
                          label="Settings"
                          icon={<Settings size={16} />}
                          onClick={() => setOpenAccountMenu(false)}
                        />
                        <AccountMenuLink
                          to="/hub/billing"
                          label="Upgrade Workspace"
                          icon={<ArrowUpCircle size={16} />}
                          onClick={() => setOpenAccountMenu(false)}
                        />
                      </div>

                      <div className="border-t border-slate-100 px-2 py-1">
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

          <main className="px-8 py-8">
            <div className="mx-auto max-w-[1680px]">
              <Outlet />
            </div>
          </main>
        </div>
      </div>

      <CreateBoardModal open={openCreateBoard} onClose={() => setOpenCreateBoard(false)} />

      <InviteWorkspaceMemberModal
        open={openInviteWorkspaceModal}
        onClose={() => setOpenInviteWorkspaceModal(false)}
      />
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
  return (
    <NavLink
      to={to}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition ${isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50'
        } ${collapsed ? 'justify-center px-0' : ''}`
      }
    >
      {icon}
      {!collapsed && <span>{label}</span>}
    </NavLink>
  )
}

function WorkspaceMembersRow({
  onOpenInvite,
  onGoMembers,
}: {
  onOpenInvite: () => void
  onGoMembers: () => void
}) {
  return (
    <div className="group flex w-full items-center rounded-xl px-3 py-2.5 text-[15px] font-medium text-slate-700 transition hover:bg-slate-50">
      <button
        type="button"
        onClick={onGoMembers}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <span className="flex w-5 shrink-0 items-center justify-center text-slate-600">
          <Users size={18} strokeWidth={2.2} />
        </span>
        <span>Members</span>
      </button>

      <div className="ml-2 flex shrink-0 items-center gap-1 opacity-0 pointer-events-none transition-opacity group-hover:opacity-100 group-hover:pointer-events-auto">
        <button
          type="button"
          onClick={onOpenInvite}
          className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900"
          title="Invite member"
        >
          <UserPlus size={16} />
        </button>
        <button
          type="button"
          onClick={onGoMembers}
          className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900"
          title="View members"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

function WorkspaceRowWithAction({
  label,
  icon,
  onNavigate,
}: {
  to: string
  label: string
  icon: React.ReactNode
  onNavigate: () => void
}) {
  return (
    <div className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center rounded-xl px-3 py-2.5 text-[15px] font-medium text-slate-700 transition hover:bg-slate-50">
      <button
        type="button"
        onClick={onNavigate}
        className="flex min-w-0 items-center gap-3 text-left"
      >
        <span className="flex w-5 shrink-0 items-center justify-center text-slate-600">
          {icon}
        </span>
        <span>{label}</span>
      </button>

      <div className="ml-4 flex shrink-0 items-center border-l border-slate-200 pl-3 opacity-0 transition-opacity pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto">
        <button
          type="button"
          onClick={onNavigate}
          className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900"
          title={`View ${label.toLowerCase()}`}
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  )
}

function CollapsedIconButton({
  title,
  icon,
  onClick,
}: {
  title: string
  icon: React.ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="flex w-full items-center justify-center rounded-2xl px-3 py-3 text-slate-700 transition hover:bg-slate-50"
    >
      {icon}
    </button>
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
