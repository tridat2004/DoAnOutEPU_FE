import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import { ActionsMenu } from '../../../components/common/actions-menu'
import type { BoardColumn, BoardTaskItem } from '../api/board.api'
import { TaskBoardCard } from './task-board-card'

type Props = {
  column: BoardColumn
  totalTaskCount?: number
  canManage?: boolean
  canMoveLeft?: boolean
  canMoveRight?: boolean
  /** Omit to hide the quick-add control (user lacks task.create). */
  onQuickCreateTask?: (input: { title: string; statusId: string }) => Promise<void>
  onSuggest?: (task: BoardTaskItem) => void
  onOpenTask?: (task: BoardTaskItem, column: BoardColumn) => void
  onEdit?: (column: BoardColumn) => void
  onDelete?: (column: BoardColumn) => void
  onMove?: (column: BoardColumn, direction: -1 | 1) => void
}

export function BoardColumnComponent({
  column,
  totalTaskCount = column.tasks.length,
  canManage = false,
  canMoveLeft = false,
  canMoveRight = false,
  onQuickCreateTask,
  onOpenTask,
  onSuggest,
  onEdit,
  onDelete,
  onMove,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: { type: 'column', column },
  })

  const [isAddingTask, setIsAddingTask] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const isAtWipLimit =
    column.wipLimit !== null && totalTaskCount >= column.wipLimit

  async function handleSubmit() {
    const title = newTaskTitle.trim()
    if (!title || isSubmitting || isAtWipLimit || !onQuickCreateTask) return

    try {
      setIsSubmitting(true)
      await onQuickCreateTask({ title, statusId: column.statusId })
      setNewTaskTitle('')
      setIsAddingTask(false)
    } catch {
      window.alert('Unable to create the task')
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleCancel() {
    if (isSubmitting) return
    setNewTaskTitle('')
    setIsAddingTask(false)
  }

  return (
    <section className="min-w-0 self-start rounded-xl bg-slate-100 p-3">
      <div className="mb-3 flex min-h-8 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: column.color ?? '#64748b' }}
          />
          <h3 className="truncate text-sm font-semibold text-slate-800">
            {column.name}
          </h3>
          <span
            className={`shrink-0 text-xs font-semibold ${
              isAtWipLimit ? 'text-red-600' : 'text-slate-500'
            }`}
          >
            {totalTaskCount}
            {column.wipLimit !== null ? ` / ${column.wipLimit}` : ''}
          </span>
        </div>

        {canManage && (
          <ActionsMenu label={`Actions for ${column.name}`} actions={[
            { label: 'Move column left', disabled: !canMoveLeft, onClick: () => onMove?.(column, -1) },
            { label: 'Move column right', disabled: !canMoveRight, onClick: () => onMove?.(column, 1) },
            { label: 'Edit column', onClick: () => onEdit?.(column) },
            { label: 'Delete column', danger: true, onClick: () => onDelete?.(column) },
          ]} />
        )}
      </div>

      <SortableContext
        items={column.tasks.map((task) => task.id)}
        strategy={verticalListSortingStrategy}
      >
        <div
          ref={setNodeRef}
          className={`min-h-12 space-y-2 rounded-md p-1 transition ${
            isOver ? 'bg-blue-50' : ''
          }`}
        >
          {column.tasks.length === 0 && (
            <div className="rounded-md border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-400">
              No tasks yet
            </div>
          )}

          {column.tasks.map((task) => (
            <TaskBoardCard
              key={task.id}
              task={task}
              onSuggest={onSuggest}
              completed={['done', 'completed'].includes(column.code.toLowerCase())}
              onOpen={(selectedTask) => onOpenTask?.(selectedTask, column)}
            />
          ))}
        </div>
      </SortableContext>

      {onQuickCreateTask && <div className="mt-3">
        {!isAddingTask ? (
          <button
            type="button"
            onClick={() => setIsAddingTask(true)}
            disabled={isAtWipLimit}
            title={isAtWipLimit ? 'Column has reached its WIP limit' : 'Add task'}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium text-slate-600 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:bg-transparent"
          >
            <Plus size={16} />
            {isAtWipLimit ? 'WIP limit reached' : 'Add task'}
          </button>
        ) : (
          <div className="rounded-md border border-slate-200 bg-white p-3 shadow-sm">
            <textarea
              value={newTaskTitle}
              onChange={(event) => setNewTaskTitle(event.target.value)}
              rows={3}
              autoFocus
              placeholder="Enter task title..."
              className="w-full resize-none rounded-md border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-blue-400"
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault()
                  handleCancel()
                }
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  void handleSubmit()
                }
              }}
            />

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={!newTaskTitle.trim() || isSubmitting}
                className="rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
              >
                {isSubmitting ? 'Creating...' : 'Add task'}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSubmitting}
                className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>}
    </section>
  )
}
