import { isAxiosError } from 'axios'
import { useRef, useState } from 'react'
import { Plus, Sparkles, Trash2, Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { generateProjectDraft, type ProjectDraft } from '../api/project-draft.api'
import { createProjectsApi } from '../../projects/api/projects.api'
import { generateProjectKey } from '../../projects/utils/generate-project-key'
import { getBoardApi } from '../../board/api/board.api'
import { createTaskApi } from '../../tasks/api/tasks.api'

export function AiProjectForm({ onClose, onBusyChange }: { onClose: () => void; onBusyChange: (busy: boolean) => void }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [idea, setIdea] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [draft, setDraft] = useState<ProjectDraft>({ objective: '', scope: '', tasks: [] })
  const [generated, setGenerated] = useState(false)
  const [busy, setBusy] = useState<'generate' | 'create' | null>(null)
  const [error, setError] = useState('')
  const [partial, setPartial] = useState(false)
  const progress = useRef<{ projectId: string; nextTask: number } | null>(null)
  const locked = !!busy || partial
  const invalidDates = !!(startDate && endDate && endDate < startDate)
  const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-600 disabled:bg-slate-50'

  function setPending(value: 'generate' | 'create' | null) { setBusy(value); onBusyChange(!!value) }

  async function generate() {
    if (busy || !name.trim() || !idea.trim() || invalidDates) return
    if (generated && !window.confirm('Replace the current draft with new AI suggestions?')) return
    setError('')
    setPending('generate')
    try {
      const result = await generateProjectDraft({ name: name.trim(), idea: idea.trim(), startDate: startDate || undefined, endDate: endDate || undefined })
      setDraft(result)
      setGenerated(true)
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined
      setError(status === 429 ? 'AI drafting is busy. Wait a moment and try again. Your edits have been kept.'
        : status === 504 || (isAxiosError(error) && error.code === 'ECONNABORTED') ? 'AI drafting timed out. Your edits have been kept. Please try again.'
        : status === 503 ? 'AI drafting is unavailable. You can still edit and create your project manually.'
        : 'Unable to generate a draft. Your edits have been kept. Please try again.')
    }
    finally { setPending(null) }
  }

  async function create() {
    if (busy || !name.trim() || invalidDates || draft.tasks.some((task) => !task.title.trim())) return
    setError('')
    setPending('create')
    try {
      if (!progress.current) {
        const description = [draft.objective.trim() && `Objective\n${draft.objective.trim()}`, draft.scope.trim() && `Scope\n${draft.scope.trim()}`].filter(Boolean).join('\n\n') || idea.trim()
        const result = await createProjectsApi({ name: name.trim(), projectKey: generateProjectKey(name), description, startDate: startDate || undefined, endDate: endDate || undefined })
        progress.current = { projectId: result.data.id, nextTask: 0 }
        setPartial(true)
        void queryClient.invalidateQueries({ queryKey: ['projects'] })
      }
      const checkpoint = progress.current
      if (draft.tasks.length) {
        const board = await getBoardApi(checkpoint.projectId)
        const status = board.data.columns.find((column) => column.code.toLowerCase() === 'todo') || board.data.columns[0]
        if (!status) throw new Error('No task status available')
        while (checkpoint.nextTask < draft.tasks.length) {
          const task = draft.tasks[checkpoint.nextTask]
          await createTaskApi(checkpoint.projectId, { title: task.title.trim(), statusId: status.statusId, description: task.category ? `Category: ${task.category}` : undefined })
          checkpoint.nextTask++
        }
      }
      void queryClient.invalidateQueries({ queryKey: ['projects'] })
      void queryClient.invalidateQueries({ queryKey: ['board', checkpoint.projectId] })
      progress.current = null
      setPartial(false)
      setName('')
      setIdea('')
      setStartDate('')
      setEndDate('')
      setDraft({ objective: '', scope: '', tasks: [] })
      setGenerated(false)
      onClose()
      navigate(`/projects/${checkpoint.projectId}/board`)
    } catch {
      setError(progress.current ? `Project created. ${progress.current.nextTask} of ${draft.tasks.length} tasks added. Retry to add the remaining tasks.` : 'Unable to create the project. Your draft has been kept. Please try again.')
    } finally { setPending(null) }
  }

  return <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
    <fieldset disabled={locked} className="space-y-4">
      <label className="block text-sm font-medium text-slate-700">Project name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Online shop" className={`mt-2 ${field}`} /></label>
      <label className="block text-sm font-medium text-slate-700">Short idea<textarea value={idea} onChange={(event) => setIdea(event.target.value)} rows={5} placeholder="Describe what you want to build and who it is for..." className={`mt-2 resize-y ${field}`} /></label>
      <div className="grid grid-cols-2 gap-3"><label className="text-sm font-medium text-slate-700">Start date<input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className={`mt-2 ${field}`} /></label><label className="text-sm font-medium text-slate-700">End date<input type="date" min={startDate || undefined} value={endDate} onChange={(event) => setEndDate(event.target.value)} className={`mt-2 ${field}`} /></label></div>
      {invalidDates && <p role="alert" className="text-sm text-red-600">End date must be on or after start date.</p>}
      <button type="button" onClick={() => void generate()} disabled={locked || !name.trim() || !idea.trim() || invalidDates} className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50">{busy === 'generate' ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}Write description with AI</button>
      <p className="text-sm leading-6 text-slate-500">AI only suggests. You can edit every detail before creating the project.</p>
    </fieldset>
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-5 flex items-center justify-between gap-3"><h3 className="text-base font-semibold text-slate-900">{generated ? 'AI-suggested draft' : 'Project draft'}</h3><span className="rounded bg-teal-50 px-2 py-1 text-sm font-medium text-teal-700">Editable</span></div>
      <fieldset disabled={locked} className="space-y-4">
        <label className="block text-sm font-medium text-slate-700">Objective<textarea value={draft.objective} onChange={(event) => setDraft({ ...draft, objective: event.target.value })} placeholder="What should this project achieve?" rows={3} className={`mt-2 ${field}`} /></label>
        <label className="block text-sm font-medium text-slate-700">Scope<textarea value={draft.scope} onChange={(event) => setDraft({ ...draft, scope: event.target.value })} placeholder="What is included, and what is out of scope?" rows={3} className={`mt-2 ${field}`} /></label>
        <div><h4 className="mb-2 text-base font-medium text-slate-700">{generated ? 'Suggested tasks' : 'Tasks'}</h4>
          <div className="space-y-2">{draft.tasks.map((task, index) => <div key={index} className="flex items-start gap-2 rounded-lg bg-slate-50 p-2"><div className="min-w-0 flex-1"><input aria-label={`Task ${index + 1} title`} value={task.title} onChange={(event) => setDraft({ ...draft, tasks: draft.tasks.map((item, i) => i === index ? { ...item, title: event.target.value } : item) })} placeholder="Task title" className={field} /><input aria-label={`Task ${index + 1} category`} value={task.category || ''} onChange={(event) => setDraft({ ...draft, tasks: draft.tasks.map((item, i) => i === index ? { ...item, category: event.target.value } : item) })} placeholder="Category (optional)" className="mt-1 w-full bg-transparent px-2 py-1 text-sm text-slate-500" /></div><button type="button" aria-label={`Remove task ${index + 1}`} onClick={() => setDraft({ ...draft, tasks: draft.tasks.filter((_, i) => i !== index) })} className="rounded p-2 text-slate-400 hover:text-red-600"><Trash2 size={15} /></button></div>)}</div>
          <button type="button" onClick={() => setDraft({ ...draft, tasks: [...draft.tasks, { title: '', category: '' }] })} className="mt-2 flex items-center gap-1 text-sm font-medium text-teal-700"><Plus size={16} />Add task</button>
        </div>
      </fieldset>
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-2">{generated && <button type="button" onClick={() => void generate()} disabled={locked} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-semibold disabled:opacity-50">Rewrite</button>}<button type="button" onClick={() => void create()} disabled={!!busy || !name.trim() || invalidDates || draft.tasks.some((task) => !task.title.trim())} className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50">{busy === 'create' && <Loader2 size={16} className="animate-spin" />}{partial ? 'Retry remaining tasks' : draft.tasks.length ? 'Create project and tasks' : 'Create project'}</button></div>
    </section>
  </div>
}

