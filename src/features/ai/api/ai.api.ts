import type { Capacity } from '../../capacity/capacity.api'
import { api } from '../../../lib/axios'
import type { ApiResponse } from '../../auth/types/auth.types'

export type AssigneeCandidate = {
  capacity?: Capacity
  userId: string
  fullName: string
  role: string
  skills: { skillName: string; levelScore: number }[]
  openTasksCount: number
  finalScore: number
  reasonText: string
  scoreBreakdownJson: Record<string, number>
  missingEvidence: string[]
  /** Main concern written by the AI; empty when it sees none. */
  risk?: string
}
export const AI_RANKING = 'ai-v1'
/** Used when the AI is unavailable. */
export const RULE_RANKING = 'catalog-v2'
export type AssigneeRecommendation = {
  recommendationId: string
  generatedAt: string
  algorithmVersion: string
  taskUpdatedAt: string
  recommendedUser: { id: string; fullName: string; role: string }
  finalScore: number
  reasonText: string
  topCandidates: AssigneeCandidate[]
}
const path = (projectId: string, taskId: string) => `/projects/${projectId}/tasks/${taskId}/ai`
export async function recommendAssignees(projectId: string, taskId: string) {
  const response = await api.post<ApiResponse<AssigneeRecommendation>>(`${path(projectId, taskId)}/recommend`)
  return response.data.data
}
export async function getLatestRecommendation(projectId: string, taskId: string) {
  const response = await api.get<ApiResponse<AssigneeRecommendation | null>>(`${path(projectId, taskId)}/recommendations/latest`)
  return response.data.data
}
export async function assignRecommendation(projectId: string, taskId: string, payload: {
  allowOverload?: boolean; recommendationId: string; userId: string; expectedTaskUpdatedAt: string
}) {
  const response = await api.post<ApiResponse<{ assigneeUserId: string; taskUpdatedAt: string; alreadyApplied: boolean }>>(`${path(projectId, taskId)}/assign`, payload)
  return response.data.data
}
