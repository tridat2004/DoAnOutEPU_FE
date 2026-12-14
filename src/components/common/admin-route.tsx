import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../../features/auth/store/auth-store'

/** Renders children only for system admins; everyone else is sent back to the projects hub. */
export function AdminRoute({ children }: { children: ReactNode }) {
  const isAdmin = useAuthStore((state) => state.user?.systemRole === 'ADMIN')
  return isAdmin ? <>{children}</> : <Navigate to="/hub/workspace-boards" replace />
}
