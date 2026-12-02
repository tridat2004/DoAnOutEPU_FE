import { api } from '../../lib/axios'
import type { ApiResponse } from '../auth/types/auth.types'
import { isAxiosError } from 'axios'
export type Skill = { id: string; name: string; category: string; aliases?: string[] }
export type SkillChoice = { skillId: string; level: number }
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
  extract: async (text: string) => (await api.post<ApiResponse<{ skills: SkillChoice[] }>>('/users/me/skills/import', { text }, { timeout: 80000 })).data.data,
  extractFile: async (file: File) => { if(file.size>5*1024*1024) throw new Error('Choose a file up to 5 MB.'); const form=new FormData();form.append('file',file); return (await api.post<ApiResponse<{skills:SkillChoice[]}>>('/users/me/skills/import-file',form,{timeout:95000,headers:{'Content-Type':'multipart/form-data'}})).data.data },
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
