import { useState } from 'react'
import type { ReactNode } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react'
import type { BoardColumn, BoardTaskItem } from '../api/board.api'
import { TaskBoardCard } from './task-board-card'

type Props = {
  column: BoardColumn
  totalTaskCount?: number
  canManage?: boolean
  canMoveLeft?: boolean
  canMoveRight?: boolean
  onQuickCreateTask: (input: { title: string; statusId: string }) => Promise<void>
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
    if (!title || isSubmitting || isAtWipLimit) return

    try {
      setIsSubmitting(true)
      await onQuickCreateTask({ title, statusId: column.statusId })
      setNewTaskTitle('')
      setIsAddingTask(false)
    } catch {
      window.alert('Khong the tao task')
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
    <section className="w-[300px] shrink-0 rounded-lg border border-slate-200 bg-slate-50 p-3">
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
          <div className="flex shrink-0 items-center">
            <IconButton
              label="Move column left"
              disabled={!canMoveLeft}
              onClick={() => onMove?.(column, -1)}
            >
              <ChevronLeft size={15} />
            </IconButton>
            <IconButton
              label="Move column right"
              disabled={!canMoveRight}
              onClick={() => onMove?.(column, 1)}
            >
              <ChevronRight size={15} />
            </IconButton>
            <IconButton label="Edit column" onClick={() => onEdit?.(column)}>
              <Pencil size={14} />
            </IconButton>
            <IconButton label="Delete column" onClick={() => onDelete?.(column)} danger>
              <Trash2 size={14} />
            </IconButton>
          </div>
        )}
      </div>

      <SortableContext
        items={column.tasks.map((task) => task.id)}
        strategy={verticalListSortingStrategy}
      >
        <div
          ref={setNodeRef}
          className={`min-h-[320px] space-y-3 rounded-md p-1 transition ${
            isOver ? 'bg-blue-50' : ''
          }`}
        >
          {column.tasks.length === 0 && (
            <div className="rounded-md border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-400">
              Chua co task nao
            </div>
          )}

          {column.tasks.map((task) => (
            <TaskBoardCard
              key={task.id}
              task={task}
              onOpen={(selectedTask) => onOpenTask?.(selectedTask, column)}
            />
          ))}
        </div>
      </SortableContext>

      <div className="mt-3">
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
              placeholder="Nhap ten task..."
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
                {isSubmitting ? 'Dang tao...' : 'Add task'}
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
      </div>
    </section>
  )
}

function IconButton({
  label,
  disabled,
  danger = false,
  onClick,
  children,
}: {
  label: string
  disabled?: boolean
  danger?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`grid h-7 w-7 place-items-center rounded-md transition disabled:cursor-not-allowed disabled:opacity-30 ${
        danger
          ? 'text-slate-400 hover:bg-red-50 hover:text-red-600'
          : 'text-slate-400 hover:bg-slate-200 hover:text-slate-700'
      }`}
    >
      {children}
    </button>
  )
}
