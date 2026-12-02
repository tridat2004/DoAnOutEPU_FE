import { api } from '../../lib/axios'
import { isAxiosError } from 'axios'
import type { Candidate } from '../profile/profile.api'
import type { UpdateTaskPayload } from '../tasks/types/task.types'
export type Capacity = { status: 'known' | 'partial' | 'unknown'; startDate: string | null; endDate: string | null; weeklyHours: number; capacityHours: number; allocatedHours: number; proposedHours: number; availableHours: number; overloadHours: number; overbookedDays: number; overlappingTasks: number; unknownTasks: number }
export type SuggestedMember = Candidate & { score: number; skillScore: number; matchedSkills: string[]; requiredSkillCount: number; capacity: Capacity; reason: string }
export const capacityApi = {
  members: async (id: string) => (await api.get<{data:{candidates:SuggestedMember[];message:string;incompleteTasks:number}}>(`/projects/${id}/member-suggestions`)).data.data,
  preview: async (id:string,task:string,changes:UpdateTaskPayload) => (await api.post<{data:{capacity:Capacity|null;message?:string}}>(`/projects/${id}/tasks/${task}/capacity-preview`,changes)).data.data,
  summary: async (id:string) => (await api.get<{data:{startDate:string;endDate:string;unassigned:number;overdue:number;missingSchedule:number;members:{id:string;fullName:string;capacity:Capacity}[]}}>(`/projects/${id}/capacity-summary`)).data.data,
}
export async function confirmCapacity<T>(save:(allowOverload:boolean)=>Promise<T>):Promise<T> {
  try { return await save(false) } catch(error) {
    if (isAxiosError(error) && error.response?.data?.error === 'CAPACITY_OVERLOAD' && window.confirm(`${error.response.data.message}\n\nAssign/save despite this overload?`)) return save(true)
    throw error
  }
}
