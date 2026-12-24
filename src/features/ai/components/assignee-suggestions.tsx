import { CapacityNote } from '../../capacity/capacity-panel'
import { confirmCapacity } from '../../capacity/capacity.api'
import { useTaskDetail } from '../../tasks/hooks/use-tasks'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Loader2, Sparkles, Check } from 'lucide-react'
import { useState } from 'react'
import { recommendAssignees, getLatestRecommendation, assignRecommendation, AI_RANKING, RULE_RANKING, type AssigneeCandidate } from '../api/ai.api'
import { useProjectDetail } from '../../projects/hooks/use-projects'

function errorMessage(error: unknown) {
  const status = isAxiosError(error) ? error.response?.status : undefined
  if (isAxiosError(error) && error.response?.data?.error === 'AI_SKILLS_REQUIRED') return 'Review and confirm the required skills above before requesting suggestions.'
  if (isAxiosError(error) && error.response?.data?.error === 'AI_NO_CANDIDATES') return 'Add an active project member with permission to update tasks before requesting suggestions.'
  if (isAxiosError(error) && error.response?.data?.error === 'CAPACITY_OVERLOAD') return error.response.data.message
  if (status === 409) return 'The task or eligible members changed. Recalculate suggestions before assigning.'
  if (status === 429) return 'Too many AI requests. Wait a minute and try again.'
  if (status === 403) return 'You do not have permission to assign tasks in this project.'
  if (status === 404) return 'This task or project is no longer available.'
  if (status === 504) return 'Suggestions took too long. Please try again.'
  if (status === 502 || status === 503) return 'The suggestion service is unavailable. Please try again later.'
  return 'Unable to complete this request. Please try again.'
}
export function AssigneeSuggestions({ projectId, taskId, assigneeId }: {
  projectId: string; taskId: string; assigneeId?: string | null
}) {
  const client = useQueryClient()
  const { data: project } = useProjectDetail(projectId)
  const task = useTaskDetail(projectId, taskId)
  const canAssign = project?.data.myPermissions?.includes('task.assign') ?? false
  const queryKey = ['assignee-recommendation', projectId, taskId]
  const latest = useQuery({ queryKey, queryFn: () => getLatestRecommendation(projectId, taskId), enabled: canAssign, retry: false })
  const [stale, setStale] = useState(false)
  const recommendation = useMutation({
    mutationFn: () => recommendAssignees(projectId, taskId),
    onMutate: async () => { await client.cancelQueries({ queryKey }) },
    onSuccess: data => { client.setQueryData(queryKey, data); setStale(false); update.reset() },
    onError: error => { if (isAxiosError(error) && [400, 403, 404, 409].includes(error.response?.status ?? 0)) setStale(true) },
  })
  const update = useMutation({
    mutationFn: (userId: string) => {
      const result = latest.data
      if (!canAssign || !result) throw new Error('No authorized recommendation')
      return confirmCapacity(allowOverload => assignRecommendation(projectId, taskId, { allowOverload, recommendationId: result.recommendationId, userId, expectedTaskUpdatedAt: result.taskUpdatedAt }))
    },
    onError: error => { if (isAxiosError(error) && [403, 404, 409].includes(error.response?.status ?? 0)) setStale(true) },
    onSuccess: () => {
      for (const key of [ ['tasks', projectId], ['task-detail', projectId, taskId], ['task-histories', projectId, taskId],
        ['board', projectId], ['timeline', projectId], ['dashboard', projectId], ['activity'], ['project-activity', projectId], ['notifications'], ['capacity-summary'], ['member-suggestions'] ]) {
        void client.invalidateQueries({ queryKey: key })
      }
      setStale(true)
    },
  })
  const accessDenied = [latest.error, recommendation.error, update.error].some(error => isAxiosError(error) && [403, 404].includes(error.response?.status ?? 0))
  const result = canAssign && !accessDenied ? latest.data : undefined
  const busy = recommendation.isPending || update.isPending
  const byAi = result?.algorithmVersion === AI_RANKING
  const current = byAi || result?.algorithmVersion === RULE_RANKING
  const noMatch = !!result && current && result.topCandidates.every(c => c.finalScore === 0)
  const assignedId = update.data?.assigneeUserId ?? assigneeId
  return (
    <section aria-label="Suggested assignees" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900"><Sparkles size={16} className="text-teal-700" />Suggested assignees</h3>
        <button type="button" disabled={!canAssign || busy || latest.isFetching} onClick={() => recommendation.mutate()} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-50">
          {recommendation.isPending ? <Loader2 size={14} className="animate-spin" aria-label="Finding suggestions" /> : result ? 'Recalculate' : 'Suggest'}
        </button>
      </div>

      {latest.isFetching && <p role="status" className="mt-3 text-sm text-slate-500">Loading saved suggestions...</p>}
      {(recommendation.error || latest.error) && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorMessage(recommendation.error || latest.error)}</p>}
      {update.error && <p role="alert" className="mt-3 text-sm text-red-700">{errorMessage(update.error)}</p>}
      {result && !current && <p className="mt-3 text-sm text-amber-700">These suggestions use an older method. Confirm task skills and recalculate before assigning.</p>}
      {noMatch && <p role="status" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">No suitable match. Check member skills and availability.</p>}
      {result && current && !byAi && !noMatch && <p role="status" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Ranked by the scoring rule, not by AI. Recalculate to ask the AI.</p>}
      {recommendation.isPending && <p role="status" className="mt-3 text-sm text-slate-500">AI is comparing the candidates...</p>}
      {result && <p className="mt-3 text-sm text-slate-500">{byAi && 'Ranked by AI. '}Updated {new Date(result.generatedAt).toLocaleTimeString('en-US', {hour:'2-digit',minute:'2-digit'})}</p>}
      {!result && !busy && !latest.isFetching && !latest.error && canAssign && <div className="mt-4 rounded-xl border border-dashed border-teal-200 bg-teal-50/50 p-5 text-center text-sm text-slate-600">Find the right person for this task.<button type="button" onClick={() => recommendation.mutate()} className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-3 py-2.5 font-semibold text-white hover:bg-teal-800"><Sparkles size={15} />Suggest assignees</button></div>}
      <div className="mt-4 space-y-3" aria-busy={busy}>
        {result?.topCandidates.map(candidate => <CandidateCard key={candidate.userId} candidate={candidate} byAi={byAi}
          best={candidate.finalScore > 0 && candidate.userId === result.recommendedUser.id} assigned={assignedId === candidate.userId}
          pending={!canAssign || busy || stale || latest.isFetching || !current || (!!task.data?.data.updatedAt && Date.parse(task.data.data.updatedAt) !== Date.parse(result.taskUpdatedAt))} onAssign={() => update.mutate(candidate.userId)} />)}
      </div>
      {!canAssign && <p className="mt-3 text-sm text-slate-500">You need permission to assign tasks to use suggestions.</p>}
      {update.isSuccess && <p role="status" className="mt-3 flex items-center gap-2 text-sm text-teal-700"><Check size={16} />Task assigned successfully.</p>}
    </section>
  )
}
function CandidateCard({ candidate, byAi, best, assigned, pending, onAssign }: {
  candidate: AssigneeCandidate; byAi: boolean; best: boolean; assigned: boolean; pending: boolean; onAssign: () => void
}) {
  const score = Math.round(Math.min(1, Math.max(0, candidate.finalScore)) * 100)
  return <article className={`min-w-0 rounded-xl border p-3 ${best ? 'border-teal-600 ring-1 ring-teal-600' : 'border-slate-200'}`}>
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">{candidate.fullName.split(' ').map(name => name[0]).slice(0, 2).join('')}</span>
      <div className="min-w-0 flex-1"><h4 className="break-words text-base font-semibold text-slate-800">{candidate.fullName}</h4><p className="text-sm text-slate-500">{candidate.role} / {candidate.openTasksCount} open tasks</p></div>
      <strong className="text-sm text-teal-700">Match {score}%</strong>
    </div>
    <div className="mt-3 h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-teal-700" style={{ width: `${score}%` }} /></div>
    <div className="mt-2 flex flex-wrap gap-1">{candidate.skills.map(skill => <span key={skill.skillName} className="break-all rounded bg-slate-100 px-1.5 py-0.5 text-sm text-slate-600">{skill.skillName}</span>)}</div>
    {candidate.capacity && <CapacityNote value={candidate.capacity}/>}
    {byAi && <p className="mt-3 break-words text-sm leading-6 text-slate-700">{candidate.reasonText}</p>}
    {byAi && candidate.risk && <p className="mt-2 break-words text-sm leading-6 text-amber-800"><span className="font-semibold">Risk:</span> {candidate.risk}</p>}
    <details className="mt-3"><summary className="cursor-pointer text-sm text-slate-500">{byAi ? 'Data the AI used' : 'Why this person?'}</summary>{!byAi && <p className="mt-2 break-words text-sm leading-6 text-slate-500">{candidate.reasonText}</p>}
    {typeof candidate.scoreBreakdownJson.overdueScore === 'number' && <dl className="mt-2 grid grid-cols-3 gap-2 text-sm text-slate-500">{[['Skills', 'skillMatch'], ['Workload', 'workloadScore'], ['On time', 'overdueScore']].map(([label, key]) => <div key={key}><dt>{label}</dt><dd className="font-semibold text-slate-700">{Math.round(candidate.scoreBreakdownJson[key] * 100)}%</dd></div>)}</dl>}
    {candidate.missingEvidence.length > 0 && <p className="mt-2 text-sm text-amber-700">Limited evidence: {candidate.missingEvidence.map(key => ({ skills: 'matching skills', completedTaskHistory: 'completed-task history', taskSkillRequirements: 'task skill requirements', matchingSkills: 'matching skill evidence', availability: 'recorded availability' })[key] ?? key).join(', ')}.</p>}
    </details>
    <button type="button" onClick={onAssign} disabled={assigned || pending} className={`mt-3 w-full rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50 ${best ? 'bg-teal-700 text-white hover:bg-teal-800' : 'border border-slate-200 text-slate-700 hover:bg-slate-50'}`}>{assigned ? 'Assigned' : `Assign to ${candidate.fullName}`}</button>
  </article>
}



