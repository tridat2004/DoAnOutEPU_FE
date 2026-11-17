import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AxiosError } from 'axios'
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
import { Filter, Pencil, Plus, Trash2 } from 'lucide-react'

import { useAuthStore } from '../../auth/store/auth-store'
import { useProjectDetail } from '../../projects/hooks/use-projects'
import { useCreateTask } from '../../tasks/hooks/use-tasks'
import {
  useBoard,
  useBoards,
  useCreateBoard,
  useCreateBoardColumn,
  useDeleteBoard,
  useDeleteBoardColumn,
  useMoveTask,
  useReorderBoardColumns,
  useUpdateBoard,
  useUpdateBoardColumn,
} from '../hooks/use-board'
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
  const { data: boardsData, isLoading: isLoadingBoards } = useBoards(projectId)
  const [selectedBoardId, setSelectedBoardId] = useState('')
  const { data, isLoading, isError } = useBoard(
    projectId,
    selectedBoardId || undefined,
  )
  const { data: projectData } = useProjectDetail(projectId)
  const moveTaskMutation = useMoveTask(projectId)
  const createTaskMutation = useCreateTask(projectId)
  const createBoardMutation = useCreateBoard(projectId)
  const updateBoardMutation = useUpdateBoard(projectId)
  const deleteBoardMutation = useDeleteBoard(projectId)
  const createColumnMutation = useCreateBoardColumn(projectId)
  const updateColumnMutation = useUpdateBoardColumn(projectId)
  const reorderColumnsMutation = useReorderBoardColumns(projectId)
  const deleteColumnMutation = useDeleteBoardColumn(projectId)

  const currentUser = useAuthStore((state) => state.user)
  const board = data?.data
  const boards = useMemo(() => boardsData?.data ?? [], [boardsData])
  const canManage =
    projectData?.data.myPermissions?.includes('board.manage') ?? false

  const [activeTask, setActiveTask] = useState<BoardTaskItem | null>(null)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [localColumns, setLocalColumns] = useState<BoardColumn[]>([])
  const [openFilterPanel, setOpenFilterPanel] = useState(false)
  const [filters, setFilters] = useState<BoardFilterState>(defaultBoardFilterState)

  const filterPanelRef = useRef<HTMLDivElement | null>(null)
  const sensors = useSensors(useSensor(PointerSensor))

  useEffect(() => {
    if (selectedBoardId || boards.length === 0) return
    const defaultBoard = boards.find((item) => item.isDefault) ?? boards[0]
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedBoardId(defaultBoard.id)
  }, [boards, selectedBoardId])

  useEffect(() => {
    if (board?.columns) {
      // The query result is the authoritative state after a refetch or rollback.
      // eslint-disable-next-line react-hooks/set-state-in-effect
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
        id: column.statusId,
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

  if (isLoading || isLoadingBoards) {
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

    if (
      source.column.id !== targetColumn.id &&
      targetColumn.wipLimit !== null &&
      targetColumn.tasks.length >= targetColumn.wipLimit
    ) {
      window.alert('Column da dat gioi han WIP')
      return
    }

    const sourceIndex = source.column.tasks.findIndex(
      (task) => task.id === source.task.id,
    )
    const overTaskIndex = targetColumn.tasks.findIndex(
      (task) => task.id === overId,
    )
    const targetIndex =
      overTaskIndex >= 0 ? overTaskIndex : targetColumn.tasks.length

    if (
      source.column.id === targetColumn.id &&
      (activeTaskId === overId || sourceIndex === targetIndex)
    ) {
      return
    }

    const prevColumns = structuredClone(localColumns)
    const nextColumns = structuredClone(localColumns)
    const nextSourceColumn = nextColumns.find(
      (column) => column.id === source.column.id,
    )
    const nextTargetColumn = nextColumns.find(
      (column) => column.id === targetColumn.id,
    )

    if (!nextSourceColumn || !nextTargetColumn || sourceIndex < 0) return

    const [movedTask] = nextSourceColumn.tasks.splice(sourceIndex, 1)
    if (!movedTask) return

    const boundedTargetIndex = Math.min(targetIndex, nextTargetColumn.tasks.length)
    nextTargetColumn.tasks.splice(boundedTargetIndex, 0, movedTask)

    nextSourceColumn.tasks = nextSourceColumn.tasks.map((task, index) => ({
      ...task,
      position: index,
    }))
    nextTargetColumn.tasks = nextTargetColumn.tasks.map((task, index) => ({
      ...task,
      position: index,
    }))

    setLocalColumns(nextColumns)

    try {
      await moveTaskMutation.mutateAsync({
        taskId: source.task.id,
        statusId: targetColumn.statusId,
        targetIndex: boundedTargetIndex,
      })
    } catch {
      setLocalColumns(prevColumns)
      window.alert('Khong the di chuyen task')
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

    const targetColumn = localColumns.find((column) => column.statusId === statusId)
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

      if (column.statusId === statusId) {
        return {
          ...column,
          tasks: [found.task, ...column.tasks],
        }
      }

      return column
    })

    setLocalColumns(nextColumns)

    try {
      await moveTaskMutation.mutateAsync({
        taskId,
        statusId,
        targetIndex: 0,
      })
    } catch {
      setLocalColumns(prevColumns)
      window.alert('Không thể cập nhật trạng thái task')
      throw new Error('Could not update task status')
    }
  }

  async function handleCreateBoard() {
    const name = window.prompt('Ten board moi')?.trim()
    if (!name) return

    try {
      const response = await createBoardMutation.mutateAsync(name)
      setSelectedBoardId(response.data.board.id)
    } catch (error: unknown) {
      window.alert(getApiErrorMessage(error, 'Khong the tao board'))
    }
  }

  async function handleRenameBoard() {
    if (!board) return
    const name = window.prompt('Ten board', board.board.name)?.trim()
    if (!name || name === board.board.name) return

    try {
      await updateBoardMutation.mutateAsync({ boardId: board.board.id, name })
    } catch (error: unknown) {
      window.alert(getApiErrorMessage(error, 'Khong the cap nhat board'))
    }
  }

  async function handleDeleteBoard() {
    if (!board) return
    if (!window.confirm(`Xoa board "${board.board.name}"?`)) return

    try {
      await deleteBoardMutation.mutateAsync(board.board.id)
      const nextBoard = boards.find((item) => item.id !== board.board.id)
      setSelectedBoardId(nextBoard?.id ?? '')
    } catch (error: unknown) {
      window.alert(getApiErrorMessage(error, 'Khong the xoa board'))
    }
  }

  async function handleCreateColumn() {
    if (!board) return
    const name = window.prompt('Ten column moi')?.trim()
    if (!name) return
    const color = window.prompt('Mau column (hex)', '#64748B')?.trim() || '#64748B'
    const limitInput = window.prompt('WIP limit (de trong neu khong gioi han)', '')?.trim()
    if (limitInput === undefined) return
    const wipLimit = limitInput ? Number(limitInput) : undefined
    if (wipLimit !== undefined && (!Number.isInteger(wipLimit) || wipLimit < 1)) {
      window.alert('WIP limit phai la so nguyen lon hon 0')
      return
    }

    try {
      await createColumnMutation.mutateAsync({
        boardId: board.board.id,
        payload: { name, color, wipLimit },
      })
    } catch (error: unknown) {
      window.alert(getApiErrorMessage(error, 'Khong the tao column'))
    }
  }

  async function handleEditColumn(column: BoardColumn) {
    if (!board) return
    const name = window.prompt('Ten column', column.name)?.trim()
    if (!name) return
    const color = window.prompt('Mau column (hex)', column.color ?? '#64748B')?.trim()
    if (!color) return
    const limitInput = window.prompt(
      'WIP limit (de trong neu khong gioi han)',
      column.wipLimit?.toString() ?? '',
    )?.trim()
    if (limitInput === undefined) return
    const wipLimit = limitInput ? Number(limitInput) : null
    if (wipLimit !== null && (!Number.isInteger(wipLimit) || wipLimit < 1)) {
      window.alert('WIP limit phai la so nguyen lon hon 0')
      return
    }

    try {
      await updateColumnMutation.mutateAsync({
        boardId: board.board.id,
        columnId: column.id,
        payload: { name, color, wipLimit },
      })
    } catch (error: unknown) {
      window.alert(getApiErrorMessage(error, 'Khong the cap nhat column'))
    }
  }

  async function handleDeleteColumn(column: BoardColumn) {
    if (!board || !window.confirm(`Xoa column "${column.name}"?`)) return

    try {
      await deleteColumnMutation.mutateAsync({
        boardId: board.board.id,
        columnId: column.id,
      })
    } catch (error: unknown) {
      window.alert(getApiErrorMessage(error, 'Khong the xoa column'))
    }
  }

  async function handleMoveColumn(column: BoardColumn, direction: -1 | 1) {
    if (!board) return
    const currentIndex = localColumns.findIndex((item) => item.id === column.id)
    const targetIndex = currentIndex + direction
    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= localColumns.length) return

    const previous = [...localColumns]
    const next = [...localColumns]
    const [moved] = next.splice(currentIndex, 1)
    next.splice(targetIndex, 0, moved)
    setLocalColumns(next.map((item, position) => ({ ...item, position })))

    try {
      await reorderColumnsMutation.mutateAsync({
        boardId: board.board.id,
        columnIds: next.map((item) => item.id),
      })
    } catch (error: unknown) {
      setLocalColumns(previous)
      window.alert(getApiErrorMessage(error, 'Khong the sap xep column'))
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <select
              value={board.board.id}
              onChange={(event) => setSelectedBoardId(event.target.value)}
              aria-label="Select board"
              className="min-w-48 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-blue-400"
            >
              {boards.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>

            {canManage && (
              <>
                <HeaderIconButton label="Create board" onClick={() => void handleCreateBoard()}>
                  <Plus size={17} />
                </HeaderIconButton>
                <HeaderIconButton label="Rename board" onClick={() => void handleRenameBoard()}>
                  <Pencil size={16} />
                </HeaderIconButton>
                <HeaderIconButton
                  label="Delete board"
                  danger
                  disabled={boards.length <= 1}
                  onClick={() => void handleDeleteBoard()}
                >
                  <Trash2 size={16} />
                </HeaderIconButton>
                <button
                  type="button"
                  onClick={() => void handleCreateColumn()}
                  className="ml-1 inline-flex items-center gap-2 rounded-md bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
                >
                  <Plus size={16} />
                  Column
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="text-sm text-slate-500">
              {board.project.name} · {board.project.projectKey}
            </div>

            <div className="relative" ref={filterPanelRef}>
              <button
                type="button"
                onClick={() => setOpenFilterPanel((prev) => !prev)}
                className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition ${
                  openFilterPanel || activeFilterCount > 0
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
        <div className="flex min-w-full gap-4 overflow-x-auto pb-4">
          {filteredColumns.map((column, index) => (
            <BoardColumnComponent
              key={column.id}
              column={column}
              totalTaskCount={
                localColumns.find((item) => item.id === column.id)?.tasks.length ?? 0
              }
              canManage={canManage}
              canMoveLeft={index > 0}
              canMoveRight={index < filteredColumns.length - 1}
              onQuickCreateTask={handleQuickCreateTask}
              onOpenTask={handleOpenTask}
              onEdit={(item) => void handleEditColumn(item)}
              onDelete={(item) => void handleDeleteColumn(item)}
              onMove={(item, direction) => void handleMoveColumn(item, direction)}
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

function HeaderIconButton({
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
      className={`grid h-9 w-9 place-items-center rounded-md border transition disabled:cursor-not-allowed disabled:opacity-40 ${
        danger
          ? 'border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600'
          : 'border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
      }`}
    >
      {children}
    </button>
  )
}

function getApiErrorMessage(error: unknown, fallback: string) {
  if (error instanceof AxiosError) {
    const data = error.response?.data as { message?: unknown } | undefined
    if (typeof data?.message === 'string') return data.message
  }
  return fallback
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
