import { api } from '../../../lib/axios'
import type { SkillChoice } from '../../profile/profile.api'
import type { ApiResponse } from '../../auth/types/auth.types'
export type TaskSkills = {
  skills: (SkillChoice & { name: string })[]
  revision: number
  contentVersion: string
  confirmed: boolean
  stale: boolean
}
export type TaskSkillsSave = Pick<TaskSkills, 'revision' | 'contentVersion'> & { skills: SkillChoice[] }
const path = (p: string, t: string) => `/projects/${p}/tasks/${t}/skills`
export const taskSkillsApi = {
  get: async (p: string, t: string) => (await api.get<ApiResponse<TaskSkills>>(path(p, t))).data.data,
  save: async (p: string, t: string, data: TaskSkillsSave) => (await api.put<ApiResponse<TaskSkills>>(path(p, t), data)).data.data,
  suggest: async (p: string, t: string, contentVersion: string, force = false) =>
    (await api.post<ApiResponse<{ skills: SkillChoice[]; contentVersion: string; revision: number; cached: boolean }>>(
      `${path(p, t)}/suggest`, { contentVersion, force }, { timeout: 80000 })).data.data,
}
