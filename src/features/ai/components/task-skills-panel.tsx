import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'
import { useProjectDetail } from '../../projects/hooks/use-projects'
import { useTaskDetail } from '../../tasks/hooks/use-tasks'
import { SkillPicker } from '../../profile/skill-picker'
import { profileError, type SkillChoice } from '../../profile/profile.api'
import { taskSkillsApi, type TaskSkills } from '../api/task-skills.api'

export function TaskSkillsPanel({ projectId, taskId }: { projectId: string; taskId: string }) {
  const project = useProjectDetail(projectId)
  const detail = useTaskDetail(projectId, taskId)
  const permissions = project.data?.data.myPermissions ?? []
  const canRead = ['task.view', 'task.assign', 'task.update'].some(p => permissions.includes(p))
  // Requirements drive AI assignee matching, so editing them is part of task.assign.
  const canEdit = permissions.includes('task.assign')
  const state = useQuery({
    queryKey: ['task-skills', projectId, taskId, detail.data?.data.updatedAt],
    queryFn: () => taskSkillsApi.get(projectId, taskId), enabled: canRead, retry: false,
  })
  if (!canRead) return null
  return <section aria-label="Required task skills" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
    <h3 className="text-base font-semibold">Required skills</h3>

    {state.isPending ? <p className="mt-3 text-sm text-slate-500">Loading requirements...</p>
      : state.isError ? <div role="alert" className="mt-3 text-sm text-red-700">{profileError(state.error, 'Unable to load requirements.')} <button type="button" onClick={() => void state.refetch()} className="underline">Retry</button></div>
      : <Requirements key={`${state.data.revision}:${state.data.contentVersion}`} state={state.data} projectId={projectId} taskId={taskId} canEdit={canEdit} />}
  </section>
}
function Requirements({ state, projectId, taskId, canEdit }: { state: TaskSkills; projectId: string; taskId: string; canEdit: boolean }) {
  const [skills, setSkills] = useState<SkillChoice[]>(state.skills.map(({ skillId, level }) => ({ skillId, level })))
  const [review, setReview] = useState(false)
  const [edited, setEdited] = useState(false)
  const client = useQueryClient()
  const suggest = useMutation({
    mutationFn: (force: boolean) => taskSkillsApi.suggest(projectId, taskId, state.contentVersion, force),
    onSuccess: result => { setSkills(result.skills); setReview(true); setEdited(true) },
  })
  const save = useMutation({
    mutationFn: () => taskSkillsApi.save(projectId, taskId, { contentVersion: state.contentVersion, revision: state.revision, skills }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['task-skills', projectId, taskId] }),
        client.invalidateQueries({ queryKey: ['task-detail', projectId, taskId] }),
        client.invalidateQueries({ queryKey: ['assignee-recommendation', projectId, taskId] }),
      ])
    },
  })
  const busy = save.isPending || suggest.isPending
  return <div className="mt-4 space-y-3">
    {state.stale && <p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Task text changed. Review these skills and confirm again.</p>}
    {state.confirmed && !state.stale && !edited && <p role="status" className="text-sm text-emerald-700">Requirements confirmed.</p>}
    {!state.confirmed && !review && <p className="text-sm text-slate-500">Select skills, then confirm.</p>}
    {canEdit ? <>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => { if (!edited || window.confirm('Replace your unsaved skill selection with AI suggestions?')) suggest.mutate(false) }} className="inline-flex items-center gap-2 rounded-lg border border-teal-200 px-3 py-2 text-sm font-semibold text-teal-800 disabled:opacity-50"><Sparkles size={14} />{suggest.isPending ? 'Analyzing task...' : 'Suggest skills with AI'}</button>
        {suggest.isSuccess && <button type="button" disabled={busy} onClick={() => { if (window.confirm('Analyze again and replace your current selection?')) suggest.mutate(true) }} className="text-sm text-slate-600 underline">Analyze again</button>}
      </div>
      {review && <p role="status" className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">AI suggestions are not saved yet. Review and confirm.{skills.length === 0 && ' No matching catalog skills were found; choose manually.'}</p>}
      <SkillPicker comfortable title="Skills for this task" value={skills} onChange={value => { setSkills(value); setEdited(true) }} max={20} disabled={busy} allowCreate={false} />
      <button type="button" disabled={busy || (state.confirmed && !state.stale && !edited)} onClick={() => save.mutate()} className="w-full rounded-lg bg-teal-700 px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{save.isPending ? 'Saving...' : 'Confirm requirements'}</button>
    </> : <div className="flex flex-wrap gap-2">{state.skills.length ? state.skills.map(skill => <span key={skill.skillId} className="rounded bg-slate-100 px-2 py-1 text-sm">{skill.name} · level {skill.level}</span>) : <p className="text-sm text-slate-500">No required skills confirmed yet.</p>}</div>}
    {(save.isError || suggest.isError) && <div role="alert" className="text-sm leading-6 text-red-700">{profileError(save.error || suggest.error, 'Unable to analyze or save skills. You can choose them manually.')}<button type="button" onClick={() => void client.invalidateQueries({ queryKey: ['task-skills', projectId, taskId] })} className="ml-2 underline">Reload requirements</button></div>}
    {!skills.length && <p className="text-sm text-slate-500">Confirm at least one skill to get suggestions.</p>}
  </div>
}
