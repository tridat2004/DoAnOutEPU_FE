import { TaskSkillsPanel } from './task-skills-panel'
import { useEffect, useId, useRef, useState } from 'react'
import { Sparkles, X } from 'lucide-react'
import type { BoardTaskItem } from '../../board/api/board.api'
import { AssigneeSuggestions } from './assignee-suggestions'

export function AssignmentDialog({ projectId, tasks, initialTaskId, onClose }: {
  projectId: string; tasks: BoardTaskItem[]; initialTaskId?: string; onClose: () => void
}) {
  const [taskId, setTaskId] = useState(initialTaskId || tasks.find((task) => !task.assignee)?.id || tasks[0]?.id || '')
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => { dialog.current?.showModal() }, [])
  const task = tasks.find((item) => item.id === taskId)
  return <dialog ref={dialog} onCancel={onClose} aria-labelledby={id} className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl bg-slate-50 p-6 shadow-2xl backdrop:bg-slate-900/50">
    <div className="mb-5 flex items-center justify-between"><h2 id={id} className="flex items-center gap-2 text-lg font-semibold"><Sparkles size={20} className="text-teal-700" />Suggest assignees</h2><button type="button" onClick={onClose} aria-label="Close suggestions" className="rounded-lg p-2 hover:bg-slate-200"><X size={18} /></button></div>
    <label htmlFor={`${id}-task`} className="mb-2 block text-sm font-medium text-slate-600">Task</label>
    <select id={`${id}-task`} value={taskId} onChange={(event) => setTaskId(event.target.value)} className="mb-5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm">{tasks.map((item) => <option key={item.id} value={item.id}>{item.taskCode} — {item.title}</option>)}</select>
    {task ? <div key={task.id} className="space-y-4"><TaskSkillsPanel projectId={projectId} taskId={task.id} /><AssigneeSuggestions projectId={projectId} taskId={task.id} assigneeId={task.assignee?.id} /></div> : <p className="text-sm text-slate-500">Create a task to get assignee suggestions.</p>}
  </dialog>
}
