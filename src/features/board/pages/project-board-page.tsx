import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core'
import { Filter } from 'lucide-react'

import { useAuthStore } from '../../auth/store/auth-store'
import { useCreateTask } from '../../tasks/hooks/use-tasks'
import { useBoard, useUpdateTaskStatus } from '../hooks/use-board'
import type { BoardColumn, BoardTaskItem } from '../api/board.api'
import { BoardColumnComponent } from '../components/board-column'
import { BoardFilterPanel } from '../components/board-filter-panel'
import { TaskDetailModal } from '../components/task-detail-modal'
import {
  defaultBoardFilterState,
  type BoardFilterState,
} from '../types/board-filter'

export function ProjectBoardPage() {
  const { projectId = '' } = useParams()
  const { data, isLoading, isError } = useBoard(projectId)
  const updateTaskStatusMutation = useUpdateTaskStatus(projectId)
  const createTaskMutation = useCreateTask(projectId)

  const currentUser = useAuthStore((state) => state.user)
  const board = data?.data

  const [activeTask, setActiveTask] = useState<BoardTaskItem | null>(null)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [localColumns, setLocalColumns] = useState<BoardColumn[]>([])
  const [openFilterPanel, setOpenFilterPanel] = useState(false)
  const [filters, setFilters] = useState<BoardFilterState>(defaultBoardFilterState)

  const filterPanelRef = useRef<HTMLDivElement | null>(null)
  const sensors = useSensors(useSensor(PointerSensor))

  useEffect(() => {
    if (board?.columns) {
      setLocalColumns(board.columns)
    }
  }, [board])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (!filterPanelRef.current) return
      if (!filterPanelRef.current.contains(event.target as Node)) {
        setOpenFilterPanel(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])
  const availableStatuses = useMemo(
    () =>
      localColumns.map((column) => ({
        id: column.id,
        name: column.name,
      })),
    [localColumns],
  )
  const memberOptions = useMemo(() => {
    const memberMap = new Map<
      string,
      { id: string; fullName: string; avatarUrl?: string | null }
    >()

    for (const column of localColumns) {
      for (const task of column.tasks) {
        if (task.assignee) {
          memberMap.set(task.assignee.id, {
            id: task.assignee.id,
            fullName: task.assignee.fullName,
            avatarUrl: task.assignee.avatarUrl ?? null,
          })
        }
      }
    }

    return Array.from(memberMap.values())
  }, [localColumns])

  const filteredColumns = useMemo(() => {
    return localColumns.map((column) => ({
      ...column,
      tasks: column.tasks.filter((task) =>
        matchesBoardFilters(task, column.name, filters, currentUser?.id),
      ),
    }))
  }, [localColumns, filters, currentUser?.id])

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (filters.keyword.trim()) count++
    if (filters.assigneeIds.length > 0) count++
    if (filters.noAssignee) count++
    if (filters.onlyMine) count++
    if (filters.completed) count++
    if (filters.notCompleted) count++
    if (filters.noDueDate) count++
    if (filters.overdue) count++
    if (filters.dueTomorrow) count++
    if (filters.dueNext7Days) count++
    if (filters.dueNext30Days) count++
    return count
  }, [filters])

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-[520px] animate-pulse rounded-3xl bg-slate-100"
          />
        ))}
      </div>
    )
  }

  if (isError || !board) {
    return (
      <div className="rounded-3xl bg-red-50 p-6 text-red-600 shadow-sm">
        Khong the tai du lieu board.
      </div>
    )
  }

  function findTask(taskId: string) {
    for (const column of localColumns) {
      const task = column.tasks.find((item) => item.id === taskId)
      if (task) return { task, column }
    }
    return null
  }

  function handleDragStart(event: DragStartEvent) {
    const found = findTask(String(event.active.id))
    setActiveTask(found?.task || null)
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null)

    const { active, over } = event
    if (!over) return

    const activeTaskId = String(active.id)
    const overId = String(over.id)

    const source = findTask(activeTaskId)
    if (!source) return

    let targetColumn: BoardColumn | undefined
    targetColumn = localColumns.find((column) => column.id === overId)

    if (!targetColumn) {
      targetColumn = localColumns.find((column) =>
        column.tasks.some((task) => task.id === overId),
      )
    }

    if (!targetColumn) return
    if (source.column.id === targetColumn.id) return

    const prevColumns = structuredClone(localColumns)

    const nextColumns = localColumns.map((column) => {
      if (column.id === source.column.id) {
        return {
          ...column,
          tasks: column.tasks.filter((task) => task.id !== source.task.id),
        }
      }

      if (column.id === targetColumn.id) {
        return {
          ...column,
          tasks: [source.task, ...column.tasks],
        }
      }

      return column
    })

    setLocalColumns(nextColumns)

    try {
      await updateTaskStatusMutation.mutateAsync({
        taskId: source.task.id,
        statusId: targetColumn.id,
      })
    } catch {
      setLocalColumns(prevColumns)
      window.alert('Khong the cap nhat status task')
    }
  }

  async function handleQuickCreateTask(input: {
    title: string
    statusId: string
  }) {
    await createTaskMutation.mutateAsync({
      title: input.title,
      statusId: input.statusId,
    })
  }

  function handleOpenTask(task: BoardTaskItem) {
    setSelectedTaskId(task.id)
  }

  function handleCloseTaskModal() {
    setSelectedTaskId(null)
  }

  async function handleChangeTaskStatus(taskId: string, statusId: string) {
    const found = findTask(taskId)
    if (!found) {
      throw new Error('Task was not found on the board')
    }

    const prevColumns = structuredClone(localColumns)

    const targetColumn = localColumns.find((column) => column.id === statusId)
    if (!targetColumn) {
      throw new Error('Target status was not found on the board')
    }

    const nextColumns = localColumns.map((column) => {
      if (column.tasks.some((task) => task.id === taskId)) {
        return {
          ...column,
          tasks: column.tasks.filter((task) => task.id !== taskId),
        }
      }

      if (column.id === statusId) {
        return {
          ...column,
          tasks: [found.task, ...column.tasks],
        }
      }

      return column
    })

    setLocalColumns(nextColumns)

    try {
      await updateTaskStatusMutation.mutateAsync({
        taskId,
        statusId,
      })
    } catch {
      setLocalColumns(prevColumns)
      window.alert('Không thể cập nhật trạng thái task')
      throw new Error('Could not update task status')
    }
  }
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Board</h2>
            <p className="mt-1 text-sm text-slate-500">
              Quan ly task theo status dang Kanban style.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="text-sm text-slate-500">
              {board.project.name} · {board.project.projectKey}
            </div>

            <div className="relative" ref={filterPanelRef}>
              <button
                type="button"
                onClick={() => setOpenFilterPanel((prev) => !prev)}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition ${openFilterPanel || activeFilterCount > 0
                  ? 'border-blue-200 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
              >
                <Filter size={16} />
                Lọc
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-semibold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <BoardFilterPanel
                open={openFilterPanel}
                value={filters}
                members={memberOptions}
                currentUserId={currentUser?.id}
                onChange={setFilters}
                onClose={() => setOpenFilterPanel(false)}
              />
            </div>
          </div>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid min-w-full grid-cols-1 gap-5 xl:grid-cols-4">
          {filteredColumns.map((column) => (
            <BoardColumnComponent
              key={column.id}
              column={column}
              onQuickCreateTask={handleQuickCreateTask}
              onOpenTask={handleOpenTask}
            />
          ))}
        </div>

        <DragOverlay>
          {activeTask ? (
            <div className="w-[280px] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
              <div className="inline-block rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                {activeTask.taskCode}
              </div>
              <h4 className="mt-3 text-sm font-semibold text-slate-900">
                {activeTask.title}
              </h4>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <TaskDetailModal
        open={!!selectedTaskId}
        projectId={projectId}
        taskId={selectedTaskId}
        onClose={handleCloseTaskModal}
        availableStatuses={availableStatuses}
        onChangeStatus={handleChangeTaskStatus}
      />
    </div>
  )
}

function matchesBoardFilters(
  task: {
    taskCode: string
    title: string
    description?: string | null
    assignee?: { id: string } | null
    dueDate?: string | null
  },
  columnName: string,
  filters: BoardFilterState,
  currentUserId?: string,
) {
  const keyword = filters.keyword.trim().toLowerCase()

  if (keyword) {
    const haystack = [task.taskCode, task.title, task.description || '']
      .join(' ')
      .toLowerCase()

    if (!haystack.includes(keyword)) {
      return false
    }
  }

  if (filters.noAssignee && task.assignee) {
    return false
  }

  if (filters.onlyMine && currentUserId) {
    if (!task.assignee || task.assignee.id !== currentUserId) {
      return false
    }
  }

  if (filters.assigneeIds.length > 0) {
    if (!task.assignee || !filters.assigneeIds.includes(task.assignee.id)) {
      return false
    }
  }

  const normalizedColumnName = columnName.toLowerCase()
  const doneLike = ['done', 'completed', 'complete', 'closed', 'xong']
  const isCompleted = doneLike.some((item) =>
    normalizedColumnName.includes(item),
  )

  if (filters.completed && !isCompleted) {
    return false
  }

  if (filters.notCompleted && isCompleted) {
    return false
  }

  if (
    filters.noDueDate ||
    filters.overdue ||
    filters.dueTomorrow ||
    filters.dueNext7Days ||
    filters.dueNext30Days
  ) {
    const dueDate = task.dueDate ? new Date(task.dueDate) : null
    const now = new Date()

    if (filters.noDueDate && dueDate) {
      return false
    }

    if (
      !filters.noDueDate &&
      !dueDate &&
      (
        filters.overdue ||
        filters.dueTomorrow ||
        filters.dueNext7Days ||
        filters.dueNext30Days
      )
    ) {
      return false
    }

    if (dueDate) {
      const startToday = new Date(now)
      startToday.setHours(0, 0, 0, 0)

      const startTomorrow = new Date(startToday)
      startTomorrow.setDate(startTomorrow.getDate() + 1)

      const endTomorrow = new Date(startTomorrow)
      endTomorrow.setDate(endTomorrow.getDate() + 1)

      const next7Days = new Date(startToday)
      next7Days.setDate(next7Days.getDate() + 7)

      const next30Days = new Date(startToday)
      next30Days.setDate(next30Days.getDate() + 30)

      const matchesDueFilter =
        (!filters.overdue &&
          !filters.dueTomorrow &&
          !filters.dueNext7Days &&
          !filters.dueNext30Days) ||
        (filters.overdue && dueDate < now) ||
        (filters.dueTomorrow &&
          dueDate >= startTomorrow &&
          dueDate < endTomorrow) ||
        (filters.dueNext7Days && dueDate >= now && dueDate <= next7Days) ||
        (filters.dueNext30Days && dueDate >= now && dueDate <= next30Days)

      if (!matchesDueFilter) {
        return false
      }
    }
  }

  return true
}
