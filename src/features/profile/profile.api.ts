import { api } from '../../lib/axios'
import type { ApiResponse } from '../auth/types/auth.types'
import { isAxiosError } from 'axios'
export const CV_MAX_BYTES = 5 * 1024 * 1024
export type Skill = { id: string; name: string; category: string; aliases?: string[]; status?: 'approved' | 'pending' }
export type SkillChoice = { skillId: string; level: number }
/** A catalog skill the CV supports, with the quote that justified it. */
export type SkillSuggestion = SkillChoice & { evidence?: string }
/** A skill the CV supports that is not in the catalog yet. Only created if the user confirms it. */
export type NewSkillSuggestion = { name: string; category: string; level: number; evidence?: string }
export type CvImportResult = { skills: SkillSuggestion[]; newSkills: NewSkillSuggestion[] }
export type ResolvedSkill = { requested: string; name: string; skillId: string; created: boolean }
export type SkillStatus = 'approved' | 'pending'
export type AdminSkill = { id: string; name: string; category: string; status: SkillStatus; createdAt: string; createdByName: string | null; aliases: string[]; userCount: number; taskCount: number }
export type AdminSkillPage = { data: AdminSkill[]; meta: { page: number; limit: number; total: number; totalPages: number } }
export const SKILL_CATEGORIES = ['Backend', 'Frontend', 'Mobile', 'Data', 'AI', 'DevOps', 'QA', 'Design', 'Other'] as const
export type ProfileSkill = SkillChoice & { id: string; skillName: string; levelScore: number; source: string; category: string }
export type Profile = { id: string; fullName: string; email: string; username: string; bio: string; availabilityHours: number; version: number; skills: ProfileSkill[] }
export type Candidate = { id: string; fullName: string; email: string; username: string; bio: string; alreadyMember: boolean; skills: ProfileSkill[] }
export type Invitation = { id: string; email: string; role: string; expiresAt: string; deliveryStatus: string }
export type InvitePreview = { email: string; projectName: string; role: string; hasAccount: boolean; expiresAt: string; skills: (SkillChoice & { name: string })[] }
export const profileApi = {
  get: async () => (await api.get<ApiResponse<Profile>>('/users/me/profile')).data.data,
  save: async (data: Omit<Profile, 'id' | 'email' | 'username' | 'skills'> & { skills: SkillChoice[] }) => (await api.patch<ApiResponse<Profile>>('/users/me/profile', data)).data.data,
  catalog: async () => (await api.get<ApiResponse<Skill[]>>('/skills')).data.data,
  createSkill: async (name: string, category: string) => (await api.post<ApiResponse<Skill>>('/skills', { name, category })).data.data,
  /** Creates (or reuses) catalog entries for skills confirmed from a CV. New ones wait for admin review. */
  createPendingSkills: async (skills: { name: string; category: string }[]) => (await api.post<ApiResponse<{ skills: ResolvedSkill[] }>>('/skills/from-import', { skills })).data.data.skills,
  adminSkills: async ({ keyword, ...params }: { status: SkillStatus | 'all'; keyword?: string; page: number; limit: number }) =>
    (await api.get<AdminSkillPage>('/admin/skills', { params: { ...params, keyword: keyword || undefined } })).data,
  updateSkill: async (id: string, patch: { name?: string; category?: string; status?: SkillStatus }) => (await api.patch<ApiResponse<{ id: string }>>(`/admin/skills/${id}`, patch)).data.data,
  mergeSkill: async (id: string, targetId: string) => (await api.post<ApiResponse<{ mergedInto: { id: string; name: string } }>>(`/admin/skills/${id}/merge`, { targetId })).data.data,
  deleteSkill: async (id: string) => (await api.delete<ApiResponse<{ id: string }>>(`/admin/skills/${id}`)).data.data,
  /** Extracts skill suggestions from a CV. Pass projectId when a manager imports for an invitee. */
  extractCv: async ({ text, file, projectId, signal }: { text?: string; file?: File | null; projectId?: string; signal?: AbortSignal }) => {
    const base = projectId ? `/projects/${projectId}/member-skills` : '/users/me/skills'
    if (file) {
      if (file.size > CV_MAX_BYTES) throw new Error('Choose a file up to 5 MB.')
      const form = new FormData(); form.append('file', file)
      return (await api.post<ApiResponse<CvImportResult>>(`${base}/import-file`, form, { timeout: 95000, signal, headers: { 'Content-Type': 'multipart/form-data' } })).data.data
    }
    return (await api.post<ApiResponse<CvImportResult>>(`${base}/import`, { text }, { timeout: 80000, signal })).data.data
  },
  candidates: async (projectId: string, keyword: string) => (await api.get<ApiResponse<Candidate[]>>(`/projects/${projectId}/member-candidates`, { params: { keyword } })).data.data,
  invite: async (projectId: string, email: string, roleId: string, skills: SkillChoice[]) => (await api.post<ApiResponse<{ id: string; email: string }>>(`/projects/${projectId}/invitations`, { email, roleId, skills }, { timeout: 35000 })).data.data,
  pending: async (id: string) => (await api.get<ApiResponse<Invitation[]>>(`/projects/${id}/invitations`)).data.data,
  revoke: async (projectId: string, id: string) => api.delete(`/projects/${projectId}/invitations/${id}`),
  preview: async (token: string) => (await api.post<ApiResponse<InvitePreview>>('/invitations/preview', { token })).data.data,
  register: async (data: { token: string; fullName: string; username: string; password: string; skills: SkillChoice[] }) => (await api.post<ApiResponse<{ projectId: string }>>('/invitations/register', data)).data.data,
  accept: async (token: string) => (await api.post<ApiResponse<{ projectId: string }>>('/invitations/accept', { token })).data.data,
}
export function profileError(error: unknown, fallback = 'Unable to save changes. Please try again.') {
  return isAxiosError(error) && typeof error.response?.data?.message === 'string' ? error.response.data.message : fallback
}

/** Backend error code from the response envelope, e.g. SKILL_IMPORT_TIMEOUT. */
export function apiErrorCode(error: unknown): string | undefined {
  return isAxiosError(error) && typeof error.response?.data?.error === 'string' ? error.response.data.error : undefined
}
