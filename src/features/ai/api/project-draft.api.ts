import { z } from 'zod'
import { api } from '../../../lib/axios'

const draftSchema = z.object({
  objective: z.string().trim().min(1).max(2000),
  scope: z.string().trim().min(1).max(4000),
  tasks: z.array(z.object({ title: z.string().trim().min(1).max(255), category: z.string().max(100).optional() })).min(1).max(20),
})
export type ProjectDraft = z.infer<typeof draftSchema>
export type ProjectIdea = { name: string; idea: string; startDate?: string; endDate?: string }

export async function generateProjectDraft(input: ProjectIdea): Promise<ProjectDraft> {
  const response = await api.post<{ data: ProjectDraft }>('/projects/ai/draft', input, { timeout: 80000 })
  return draftSchema.parse(response.data.data)
}

