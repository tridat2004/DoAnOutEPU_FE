import { useEffect, useId, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Bot, Check, ChevronDown, ClipboardCheck, ListChecks, Loader2, Search, Send, UserRound, Users, X } from 'lucide-react'
import type { BoardTaskItem } from '../../board/api/board.api'
import { updateTaskApi } from '../../tasks/api/tasks.api'
import { apiErrorCode, profileError } from '../../profile/profile.api'
import { AgentStreamError, streamSprintPlan, type AgentProgress, type SprintAssignment, type SprintPlan, type TraceStep } from '../api/sprint-plan.api'

const MAX_TASKS = 20
const WARNING_LABEL: Record<string, string> = {
  overload: 'Pushes over capacity', weak_skill_fit: 'Weak skill fit', schedule_unknown: 'No schedule', overdue: 'Overdue',
}
const TOOL_META: Record<string, { label: string; icon: typeof Search }> = {
  get_backlog: { label: 'Read backlog and team', icon: ListChecks },
  find_candidates: { label: 'Ranked candidates', icon: Search },
  get_member: { label: 'Inspected a member', icon: UserRound },
  check_plan: { label: 'Checked draft plan', icon: ClipboardCheck },
  submit_plan: { label: 'Submitted plan', icon: Send },
}
type ApplyState = { status: 'pending' | 'done' | 'overload' | 'error'; message?: string }
type Live = { steps: TraceStep[]; thinking: { step: number; maxSteps: number } | null }

function runError(error: unknown) {
  if (error instanceof DOMException && error.name === 'AbortError') return 'Cancelled. No assignments were changed.'
  if (error instanceof AgentStreamError) return error.message
  return profileError(error, 'The agent could not finish. Try again.')
}

export function SprintPlanDialog({ projectId, tasks, onClose }: { projectId: string; tasks: BoardTaskItem[]; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const abort = useRef<AbortController | null>(null)
  const id = useId()
  const client = useQueryClient()
  const [selected, setSelected] = useState<Set<string>>(() => new Set(tasks.filter(t => !t.assignee).slice(0, MAX_TASKS).map(t => t.id)))
  const [plan, setPlan] = useState<SprintPlan | null>(null)
  const [chosen, setChosen] = useState<Set<string>>(new Set())
  const [applied, setApplied] = useState<Record<string, ApplyState>>({})
  const [startedAt, setStartedAt] = useState(0)
  const [now, setNow] = useState(0)
  const [live, setLive] = useState<Live>({ steps: [], thinking: null })
  useEffect(() => { dialog.current?.showModal(); return () => abort.current?.abort() }, [])

  const run = useMutation({
    mutationFn: () => {
      abort.current = new AbortController()
      const onProgress = (event: AgentProgress) => setLive(s => event.type === 'thinking'
        ? { ...s, thinking: { step: event.step, maxSteps: event.maxSteps } }
        : { ...s, steps: [...s.steps, event.data] })
      return streamSprintPlan(projectId, [...selected], onProgress, abort.current.signal)
    },
    onMutate: () => { const t = Date.now(); setStartedAt(t); setNow(t); setPlan(null); setApplied({}); setLive({ steps: [], thinking: null }) },
    onSuccess: (result) => {
      setPlan(result)
      setChosen(new Set(result.assignments.filter(a => a.userId && a.userId !== a.currentAssignee?.id).map(a => a.taskId)))
    },
  })
  useEffect(() => {
    if (!run.isPending) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [run.isPending])

  async function apply(taskIds: string[], allowOverload = false) {
    if (!plan) return
    for (const taskId of taskIds) {
      const row = plan.assignments.find(a => a.taskId === taskId)
      if (!row?.userId) continue
      setApplied(s => ({ ...s, [taskId]: { status: 'pending' } }))
      try {
        await updateTaskApi(projectId, taskId, { assigneeUserId: row.userId, ...(allowOverload && { allowOverload: true }) })
        setApplied(s => ({ ...s, [taskId]: { status: 'done' } }))
      } catch (error) {
        setApplied(s => ({ ...s, [taskId]: apiErrorCode(error) === 'CAPACITY_OVERLOAD'
          ? { status: 'overload', message: profileError(error, 'Exceeds capacity.') }
          : { status: 'error', message: profileError(error, 'Unable to assign.') } }))
      }
    }
    void client.invalidateQueries({ queryKey: ['board', projectId] })
  }

  const applying = Object.values(applied).some(a => a.status === 'pending')
  const toApply = plan ? [...chosen].filter(t => applied[t]?.status !== 'done') : []
  const close = () => { abort.current?.abort(); onClose() }

  return <dialog ref={dialog} onCancel={e => { e.preventDefault(); if (!applying) close() }} aria-labelledby={id}
    className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-4xl overflow-hidden rounded-2xl bg-slate-50 p-0 shadow-2xl backdrop:bg-slate-900/50 open:flex open:flex-col">
    <header className="flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
      <div>
        <h2 id={id} className="flex items-center gap-2 text-lg font-semibold"><Bot size={20} className="text-teal-700" />Plan with AI agent</h2>
        <p className="mt-1 text-sm text-slate-500">The agent investigates skills and workload with tools, checks its own draft, then proposes a plan. Nothing changes until you apply it.</p>
      </div>
      <button type="button" onClick={close} disabled={applying} aria-label="Close" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40"><X size={18} /></button>
    </header>

    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
      {!plan && !run.isPending && <TaskPicker tasks={tasks} selected={selected} onChange={setSelected} />}
      {run.isPending && <LiveTrace live={live} seconds={Math.max(0, Math.round((now - startedAt) / 1000))} count={selected.size} />}
      {run.isError && !run.isPending && <div className="space-y-4">
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{runError(run.error)}</div>
        {live.steps.length > 0 && <Trace steps={live.steps} title="Steps before it stopped" />}
      </div>}
      {plan && !run.isPending && <PlanResult plan={plan} chosen={chosen} onToggle={(taskId) => setChosen(s => { const n = new Set(s); if (n.has(taskId)) n.delete(taskId); else n.add(taskId); return n })}
        applied={applied} onForce={(taskId) => void apply([taskId], true)} />}
    </div>

    <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-white px-6 py-3">
      {run.isPending ? <button type="button" onClick={() => abort.current?.abort()} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium hover:bg-slate-50">Cancel</button>
        : plan ? <>
          <button type="button" disabled={applying} onClick={() => { setPlan(null); run.reset() }} className="mr-auto rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40">Change tasks</button>
          <button type="button" disabled={applying} onClick={() => run.mutate()} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-40">Run again</button>
          <button type="button" disabled={applying || !toApply.length} onClick={() => void apply(toApply)} className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50">
            {applying && <Loader2 size={14} className="animate-spin" />}Apply {toApply.length} assignment{toApply.length === 1 ? '' : 's'}
          </button>
        </> : <button type="button" disabled={!selected.size} onClick={() => run.mutate()} className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"><Bot size={16} />Run agent on {selected.size} task{selected.size === 1 ? '' : 's'}</button>}
    </footer>
  </dialog>
}

function TaskPicker({ tasks, selected, onChange }: { tasks: BoardTaskItem[]; selected: Set<string>; onChange: (s: Set<string>) => void }) {
  const pick = (ids: string[]) => onChange(new Set(ids.slice(0, MAX_TASKS)))
  if (!tasks.length) return <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">There are no open tasks to plan.</p>
  return <section>
    <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
      <span className="font-medium text-slate-700">Tasks to plan <span className="text-slate-400">({selected.size}/{MAX_TASKS})</span></span>
      <span className="ml-auto flex gap-1">
        <button type="button" onClick={() => pick(tasks.filter(t => !t.assignee).map(t => t.id))} className="rounded-md px-2 py-1 text-teal-700 hover:bg-teal-50">Unassigned</button>
        <button type="button" onClick={() => pick(tasks.map(t => t.id))} className="rounded-md px-2 py-1 text-teal-700 hover:bg-teal-50">All open</button>
        <button type="button" onClick={() => onChange(new Set())} className="rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100">Clear</button>
      </span>
    </div>
    <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
      {tasks.map(t => {
        const checked = selected.has(t.id), disabled = !checked && selected.size >= MAX_TASKS
        return <li key={t.id}><label className={`flex items-center gap-3 px-4 py-2.5 text-sm ${disabled ? 'opacity-50' : 'cursor-pointer hover:bg-slate-50'}`}>
          <input type="checkbox" checked={checked} disabled={disabled} onChange={() => { const n = new Set(selected); if (checked) n.delete(t.id); else n.add(t.id); onChange(n) }} className="h-4 w-4 accent-teal-700" />
          <span className="w-20 shrink-0 font-mono text-xs text-slate-500">{t.taskCode}</span>
          <span className="min-w-0 flex-1 truncate text-slate-800">{t.title}</span>
          <span className="shrink-0 text-xs text-slate-500">{t.assignee?.fullName ?? <span className="italic text-slate-400">Unassigned</span>}</span>
        </label></li>
      })}
    </ul>
    <p className="mt-3 text-xs text-slate-500">Tip: confirm required skills on tasks first. Without them the agent can only judge by availability.</p>
  </section>
}

function LiveTrace({ live, seconds, count }: { live: Live; seconds: number; count: number }) {
  const last = live.steps.at(-1)
  // Between a `thinking` event and the step it produces, the model is choosing its next action.
  const deciding = live.thinking && (!last || last.step < live.thinking.step)
  return <section aria-live="polite" className="mx-auto max-w-2xl">
    <div className="mb-4 flex items-center justify-between gap-3">
      <p className="flex items-center gap-2 font-medium text-slate-800"><Loader2 size={16} className="animate-spin text-teal-700" />Agent is planning {count} task{count === 1 ? '' : 's'}</p>
      <p className="text-xs tabular-nums text-slate-500">{live.thinking ? `Turn ${live.thinking.step}/${live.thinking.maxSteps} · ` : ''}{seconds}s</p>
    </div>
    <ol className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      {live.steps.map((s, i) => <TraceItem key={i} step={s} fresh={i === live.steps.length - 1} />)}
      {(deciding || !live.thinking) && <li className="flex items-center gap-3 text-sm text-slate-500">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-100"><Loader2 size={14} className="animate-spin" /></span>
        {live.thinking ? 'Deciding the next step…' : 'Preparing project snapshot…'}
      </li>}
    </ol>
    <p className="mt-3 text-center text-xs text-slate-400">Each line appears when the agent finishes a tool call. Closing this window stops the agent.</p>
  </section>
}

function PlanResult({ plan, chosen, onToggle, applied, onForce }: { plan: SprintPlan; chosen: Set<string>; onToggle: (id: string) => void; applied: Record<string, ApplyState>; onForce: (id: string) => void }) {
  const toolSteps = plan.trace.filter(s => s.tool).length
  return <div className="space-y-5">
    {plan.completedByAgent
      ? <p className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500"><span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 font-medium text-teal-800"><Bot size={12} />Agent finished</span>{plan.steps} model turns · {toolSteps} tool calls · {plan.model} · window {plan.window.start} → {plan.window.end}</p>
      : <p role="status" className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><AlertTriangle size={16} className="mt-0.5 shrink-0" />The agent did not finish within its step budget. This is a rule-based fallback plan; review it carefully.</p>}
    <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-700">{plan.summary}</p>

    <section>
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Proposed assignments</h3>
      <ul className="space-y-2">{plan.assignments.map(a => <AssignmentRow key={a.taskId} a={a} checked={chosen.has(a.taskId)} onToggle={() => onToggle(a.taskId)} state={applied[a.taskId]} onForce={() => onForce(a.taskId)} />)}</ul>
    </section>

    {plan.memberLoads.some(m => m.overloadedDays) && <section className="rounded-xl border border-slate-200 bg-white p-4">
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"><Users size={15} />Workload after this plan</h3>
      <ul className="divide-y divide-slate-100 text-sm">{plan.memberLoads.map(m => <li key={m.userId} className="flex justify-between gap-4 py-1.5"><span className="truncate">{m.fullName} · {m.plannedTasks} task{m.plannedTasks === 1 ? '' : 's'}</span>
        <span className={m.overloadedDays ? 'text-amber-700' : 'text-slate-500'}>{m.overloadedDays ? `${m.overloadedDays} overloaded day${m.overloadedDays === 1 ? '' : 's'}, +${m.excessHours}h` : 'Within capacity'}</span></li>)}</ul>
    </section>}

    <Trace steps={plan.trace} />
  </div>
}

function AssignmentRow({ a, checked, onToggle, state, onForce }: { a: SprintAssignment; checked: boolean; onToggle: () => void; state?: ApplyState; onForce: () => void }) {
  const unchanged = !a.userId || a.userId === a.currentAssignee?.id
  return <li className={`rounded-xl border bg-white p-3 ${checked ? 'border-teal-300' : 'border-slate-200'}`}>
    <div className="flex items-start gap-3">
      <input type="checkbox" aria-label={`Apply ${a.taskCode}`} checked={checked && !unchanged} disabled={unchanged || state?.status === 'done' || state?.status === 'pending'} onChange={onToggle} className="mt-1 h-4 w-4 accent-teal-700" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-mono text-xs text-slate-500">{a.taskCode}</span>
          <span className="min-w-0 truncate text-sm font-medium text-slate-900">{a.title}</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          {a.currentAssignee && a.currentAssignee.id !== a.userId && <><span className="text-slate-400 line-through">{a.currentAssignee.fullName}</span><span className="text-slate-400">→</span></>}
          <span className={a.userId ? 'font-semibold text-teal-800' : 'italic text-slate-500'}>{a.fullName ?? 'Leave unassigned'}</span>
          {a.userId && a.userId === a.currentAssignee?.id && <span className="text-xs text-slate-400">(keeps current)</span>}
          {a.skillFit !== null && <span title="Computed skill fit (0-1)" className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">fit {a.skillFit.toFixed(2)}</span>}
          {a.warnings.map(w => <span key={w} className="rounded bg-amber-50 px-1.5 py-0.5 text-xs text-amber-800">{WARNING_LABEL[w] ?? w}</span>)}
        </div>
        <p className="mt-1 text-xs leading-5 text-slate-500">{a.reason}</p>
        {state?.status === 'error' && <p role="alert" className="mt-1 text-xs text-red-700">{state.message}</p>}
        {state?.status === 'overload' && <p role="alert" className="mt-1 text-xs text-amber-800">{state.message} <button type="button" onClick={onForce} className="font-semibold underline">Assign anyway</button></p>}
      </div>
      <span className="shrink-0 pt-0.5">{state?.status === 'pending' ? <Loader2 size={16} className="animate-spin text-slate-400" /> : state?.status === 'done' ? <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700"><Check size={14} />Assigned</span> : null}</span>
    </div>
  </li>
}

function TraceItem({ step: s, fresh = false }: { step: TraceStep; fresh?: boolean }) {
  const meta = s.tool ? TOOL_META[s.tool] : undefined
  const Icon = meta?.icon ?? Bot
  const tone = s.kind === 'error' ? 'bg-red-50 text-red-700' : s.kind === 'final' ? 'bg-teal-700 text-white' : 'bg-teal-50 text-teal-800'
  return <li className={`flex gap-3 ${fresh ? 'animate-[fadeIn_.3s_ease-out]' : ''}`}>
    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${tone}`}><Icon size={14} /></span>
    <div className="min-w-0 flex-1 text-sm">
      <p className="font-medium text-slate-800">{meta?.label ?? (s.kind === 'note' ? 'Note' : s.tool)}{s.kind === 'error' && <span className="ml-2 text-xs font-normal text-red-700">rejected, agent retries</span>}</p>
      {s.thought && <p className="mt-0.5 text-xs italic text-slate-500">“{s.thought}”</p>}
      {s.output && <p className="mt-1 whitespace-pre-line break-words text-xs leading-5 text-slate-600">{s.output}</p>}
    </div>
  </li>
}

function Trace({ steps, title = 'How the agent decided', defaultOpen = false }: { steps: TraceStep[]; title?: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return <section className="rounded-xl border border-slate-200 bg-white">
    <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-slate-700">
      {title} ({steps.length} step{steps.length === 1 ? '' : 's'})<ChevronDown size={16} className={`transition ${open ? 'rotate-180' : ''}`} />
    </button>
    {open && <ol className="space-y-3 border-t border-slate-100 px-4 py-4">{steps.map((s, i) => <TraceItem key={i} step={s} />)}</ol>}
  </section>
}
