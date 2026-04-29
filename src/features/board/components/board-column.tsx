import { useState } from 'react'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useDroppable } from '@dnd-kit/core'
import type { BoardColumn, BoardTaskItem } from '../api/board.api'
import { TaskBoardCard } from './task-board-card'

type Props = {
  column: BoardColumn
  onQuickCreateTask: (input: { title: string; statusId: string }) => Promise<void>
  onOpenTask?: (task: BoardTaskItem, column: BoardColumn) => void
}

export function BoardColumnComponent({
  column,
  onQuickCreateTask,
  onOpenTask,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: {
      type: 'column',
      column,
    },
  })

  const [isAddingTask, setIsAddingTask] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit() {
    const title = newTaskTitle.trim()
    if (!title || isSubmitting) return

    try {
      setIsSubmitting(true)
      await onQuickCreateTask({
        title,
        statusId: column.id,
      })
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
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
            {column.name}
          </h3>
          <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-600">
            {column.tasks.length}
          </span>
        </div>
      </div>

      <SortableContext
        items={column.tasks.map((task) => task.id)}
        strategy={verticalListSortingStrategy}
      >
        <div
          ref={setNodeRef}
          className={`min-h-[320px] space-y-3 rounded-2xl p-1 transition ${
            isOver ? 'bg-slate-100' : ''
          }`}
        >
          {column.tasks.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-4 text-sm text-slate-400">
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

      <div className="mt-4">
        {!isAddingTask ? (
          <button
            type="button"
            onClick={() => setIsAddingTask(true)}
            className="w-full rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-3 text-left text-sm font-medium text-slate-600 transition hover:border-slate-400 hover:bg-slate-50"
          >
            + Add a card
          </button>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <textarea
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              rows={3}
              autoFocus
              placeholder="Nhap ten task..."
              className="w-full resize-none rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-blue-400"
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault()
                  handleCancel()
                }

                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSubmit()
                }
              }}
            />

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!newTaskTitle.trim() || isSubmitting}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
              >
                {isSubmitting ? 'Dang tao...' : 'Add task'}
              </button>

              <button
                type="button"
                onClick={handleCancel}
                disabled={isSubmitting}
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}