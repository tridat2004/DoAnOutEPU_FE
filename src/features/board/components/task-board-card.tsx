import { ListChecks, Sparkles } from 'lucide-react'
import { CSS } from '@dnd-kit/utilities'
import { useSortable } from '@dnd-kit/sortable'
import type { BoardTaskItem } from '../api/board.api'
import { LabelChip } from '../../labels/label-chip'
import { priorityColor } from '../../../lib/priority-colors'
import { isOverdue, parseDueDate } from '../../../lib/due-date'

type Props = {
  task: BoardTaskItem
  completed?: boolean
  onSuggest?: (task: BoardTaskItem) => void
  onOpen?: (task: BoardTaskItem) => void
}

export function TaskBoardCard({ task, onOpen, onSuggest, completed = false }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: {
      type: 'task',
      task,
    },
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const overdue = !completed && task.dueDate && isOverdue(task.dueDate)

  return (
    <article ref={setNodeRef} style={style} className={`rounded-lg border border-slate-200 bg-white p-3 shadow-sm ${isDragging ? 'opacity-60' : ''}`}>
      <div {...attributes} {...listeners} aria-label={`Move ${task.taskCode}`} className="mb-2 cursor-grab text-xs text-slate-500 active:cursor-grabbing">{task.taskCode}</div>
      {task.labels?.length > 0 && <div className="mb-2 flex flex-wrap gap-1">{task.labels.map((label) => <LabelChip key={label.id} label={label} small />)}</div>}
      <button type="button" onClick={() => onOpen?.(task)} className={`w-full text-left text-sm font-medium text-slate-900 hover:text-blue-600 ${completed ? 'line-through text-slate-500' : ''}`}>{task.title}</button>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        {!completed && task.priority && <span className={`rounded px-1.5 py-0.5 font-medium ${priorityColor(task.priority.code)}`}>{task.priority.name}</span>}
        {task.dueDate && <span className={overdue ? 'rounded bg-red-50 px-1.5 py-0.5 text-red-700' : ''}>
          {overdue ? 'Overdue' : 'Due'} {parseDueDate(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </span>}
        {task.checklist && <span title="Checklist" className={`inline-flex items-center gap-1 ${task.checklist.done === task.checklist.total ? 'text-emerald-700' : ''}`}><ListChecks size={13} />{task.checklist.done}/{task.checklist.total}</span>}
        {!task.assignee && !completed && onSuggest && <button type="button" onClick={() => onSuggest(task)} className="ml-auto inline-flex items-center gap-1 rounded border border-teal-300 px-2 py-1 text-[11px] font-medium text-teal-700 hover:bg-teal-50"><Sparkles size={12} />Suggest</button>}
        {task.assignee && <span title={task.assignee.fullName} className="ml-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[10px] font-semibold text-white">{task.assignee.fullName.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>}
      </div>
    </article>
  )
}
