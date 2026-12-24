import { api } from '../../../lib/axios'
import { apiErrorCode, profileError } from '../../profile/profile.api'

export type SystemRole = 'ADMIN' | 'USER'
export type ManagedUser = {
  id: string
  email: string
  username: string
  fullName: string
  avatarUrl: string | null
  isActive: boolean
  systemRole: SystemRole
  createdAt: string
}
export type ManagedUserPage = { data: ManagedUser[]; meta: { page: number; limit: number; total: number; totalPages: number } }
export type UserDetails = { fullName: string; email: string; userName: string }

export const usersApi = {
  list: async (params: { keyword?: string; onlyActive: boolean; page: number; limit: number }) =>
    (await api.get<ManagedUserPage>('/admin/users', { params: { ...params, keyword: params.keyword || undefined } })).data,
  create: (input: UserDetails & { password: string; systemRole: SystemRole }) => api.post('/admin/users', input),
  update: (id: string, input: UserDetails) => api.patch(`/admin/users/${id}`, input),
  setActive: (id: string, isActive: boolean) => api.patch(`/admin/users/${id}/status`, { isActive }),
  setRole: (id: string, systemRole: SystemRole) => api.patch(`/admin/users/${id}/system-role`, { systemRole }),
  resetPassword: (id: string, password: string) => api.post(`/admin/users/${id}/reset-password`, { password }),
}

const MESSAGES: Record<string, string> = {
  EMAIL_ALREADY_EXISTS: 'Another account already uses this email.',
  USERNAME_ALREADY_EXISTS: 'This username is taken.',
  AUTH_USER_NOT_FOUND: 'This account no longer exists.',
  AUTH_FORBIDDEN: 'You cannot suspend or demote your own account.',
}

export function userError(error: unknown) {
  return MESSAGES[apiErrorCode(error) ?? ''] ?? profileError(error, 'Unable to save the account. Please try again.')
}
