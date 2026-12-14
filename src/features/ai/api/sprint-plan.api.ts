import { api } from '../../../lib/axios'

export type PlanWarning = 'overload' | 'weak_skill_fit' | 'schedule_unknown' | 'overdue'
export type SprintAssignment = {
  taskId: string; taskCode: string; title: string
  userId: string | null; fullName: string | null
  currentAssignee: { id: string; fullName: string | null } | null
  reason: string; skillFit: number | null; warnings: PlanWarning[]
}
export type TraceStep = { step: number; kind: 'tool' | 'note' | 'error' | 'final'; tool: string | null; input: Record<string, unknown>; output: string; thought: string }
export type SprintPlan = {
  summary: string; completedByAgent: boolean; steps: number; model: string
  window: { start: string; end: string }
  assignments: SprintAssignment[]
  memberLoads: { userId: string; fullName: string; overloadedDays: number; excessHours: number; plannedTasks: number }[]
  trace: TraceStep[]
}
export type AgentProgress =
  | { type: 'thinking'; step: number; maxSteps: number }
  | { type: 'step'; data: TraceStep }

type StreamEvent = AgentProgress
  | { type: 'result'; data: SprintPlan }
  | { type: 'error'; status: number; error?: string; message?: string }

/** Error from the agent stream, carrying the backend error code (e.g. SPRINT_AGENT_BUSY). */
export class AgentStreamError extends Error {
  readonly code?: string
  readonly status?: number
  constructor(message: string, code?: string, status?: number) {
    super(message)
    this.name = 'AgentStreamError'
    this.code = code
    this.status = status
  }
}

/**
 * Runs the planning agent and reports each step as it happens (NDJSON over fetch; axios cannot
 * stream in the browser). Mirrors the axios 401 handling: refresh the session once, then retry.
 */
export async function streamSprintPlan(projectId: string, taskIds: string[], onProgress: (event: AgentProgress) => void, signal: AbortSignal): Promise<SprintPlan> {
  const url = `${api.defaults.baseURL}/projects/${projectId}/ai/sprint-plan/stream`
  const start = () => fetch(url, { method: 'POST', credentials: 'include', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ taskIds }) })
  let response = await start()
  if (response.status === 401) {
    await api.post('/auth/refresh')
    response = await start()
  }
  if (!response.ok || !response.body) {
    const body = await response.json().catch(() => null) as { message?: string; error?: string } | null
    throw new AgentStreamError(body?.message ?? 'The agent could not start. Try again.', body?.error, response.status)
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += value
    let newline: number
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline).trim()
      buffer = buffer.slice(newline + 1)
      if (!line) continue
      const event = JSON.parse(line) as StreamEvent
      if (event.type === 'result') return event.data
      if (event.type === 'error') throw new AgentStreamError(event.message ?? 'The agent could not finish. Try again.', event.error, event.status)
      onProgress(event)
    }
  }
  throw new AgentStreamError('The agent stopped without a result. Try again.')
}
