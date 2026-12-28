import { api } from '../../../lib/axios'
import type { ApiResponse } from '../../auth/types/auth.types'

import type { Label } from '../../labels/labels.api'

export type BoardTaskItem = {
  id: string
  position?: number
  taskCode: string
  title: string
  description?: string | null
  dueDate?: string | null
  estimatedHours?: number | null
  taskType: { id: string; code: string; name: string } | null
  priority: { id: string; code: string; name: string; weight?: number } | null
  assignee: { id: string; fullName: string; avatarUrl?: string | null } | null
  reporter: { id: string; fullName: string } | null
  labels: Label[]
  /** null when the task has no checklist. */
  checklist: { done: number; total: number } | null
}

export type BoardColumn = {
  id: string
  statusId: string
  code: string
  /** Tasks in this column count as finished, whatever the column is called. */
  isDone: boolean
  name: string
  color?: string | null
  position: number
  wipLimit: number | null
  tasks: BoardTaskItem[]
}

export type BoardSummary = {
  id: string
  name: string
  position: number
  isDefault: boolean
  columns: Array<Omit<BoardColumn, 'code' | 'isDone' | 'tasks'>>
}

export type BoardResponse = ApiResponse<{
  project: { id: string; name: string; projectKey: string }
  board: Omit<BoardSummary, 'columns'>
  columns: BoardColumn[]
}>

export type BoardListResponse = ApiResponse<BoardSummary[]>

type RawBoardStatus = {
  id?: string
  code?: string
  isDone?: boolean
  name?: string
  color?: string | null
  position?: number
}

type RawBoardColumn = {
  id?: string
  code?: string
  name?: string
  color?: string | null
  position?: number
  wipLimit?: number | null
  status?: RawBoardStatus
  tasks?: BoardTaskItem[]
}

type RawBoardResponse = ApiResponse<{
  project: { id: string; name: string; projectKey: string }
  board?: Omit<BoardSummary, 'columns'>
  column?: RawBoardColumn[]
  columns?: RawBoardColumn[]
}>

export async function getBoardsApi(projectId: string): Promise<BoardListResponse> {
  const response = await api.get<BoardListResponse>(`/projects/${projectId}/boards`)
  return response.data
}

export async function getBoardApi(
  projectId: string,
  boardId?: string,
): Promise<BoardResponse> {
  const url = boardId
    ? `/projects/${projectId}/boards/${boardId}`
    : `/projects/${projectId}/board`
  const response = await api.get<RawBoardResponse>(url)
  const raw = response.data

  const normalizedColumns: BoardColumn[] = (raw.data.column ?? raw.data.columns ?? []).map(
    (item) => {
      const status = item.status ?? item
      const columnId = item.id ?? status.id

      if (!columnId || !status.id || !status.name) {
        throw new Error('Board response contains an invalid column')
      }

      return {
        id: columnId,
        statusId: status.id,
        code: status.code ?? status.id,
        isDone: item.status?.isDone ?? false,
        name: item.name ?? status.name,
        color: item.color ?? status.color ?? null,
        position: item.position ?? status.position ?? 0,
        wipLimit: item.wipLimit ?? null,
        tasks: item.tasks ?? [],
      }
    },
  )

  return {
    ...raw,
    data: {
      project: raw.data.project,
      board: raw.data.board ?? {
        id: boardId ?? 'default',
        name: 'Main Board',
        position: 0,
        isDefault: !boardId,
      },
      columns: normalizedColumns,
    },
  }
}

export async function createBoardApi(projectId: string, name: string) {
  const response = await api.post<BoardResponse>(`/projects/${projectId}/boards`, { name })
  return response.data
}

export async function updateBoardApi(projectId: string, boardId: string, name: string) {
  const response = await api.patch<BoardResponse>(
    `/projects/${projectId}/boards/${boardId}`,
    { name },
  )
  return response.data
}

export async function deleteBoardApi(projectId: string, boardId: string) {
  const response = await api.delete<ApiResponse<{ id: string }>>(
    `/projects/${projectId}/boards/${boardId}`,
  )
  return response.data
}

export type BoardColumnPayload = {
  name: string
  color?: string
  wipLimit?: number | null
}

export async function createBoardColumnApi(
  projectId: string,
  boardId: string,
  payload: BoardColumnPayload,
) {
  const response = await api.post<ApiResponse<Omit<BoardColumn, 'code' | 'tasks'>>>(
    `/projects/${projectId}/boards/${boardId}/columns`,
    payload,
  )
  return response.data
}

export async function updateBoardColumnApi(
  projectId: string,
  boardId: string,
  columnId: string,
  payload: Partial<BoardColumnPayload>,
) {
  const response = await api.patch<ApiResponse<Omit<BoardColumn, 'code' | 'tasks'>>>(
    `/projects/${projectId}/boards/${boardId}/columns/${columnId}`,
    payload,
  )
  return response.data
}

export async function reorderBoardColumnsApi(
  projectId: string,
  boardId: string,
  columnIds: string[],
) {
  const response = await api.patch<BoardResponse>(
    `/projects/${projectId}/boards/${boardId}/columns/reorder`,
    { columnIds },
  )
  return response.data
}

export async function deleteBoardColumnApi(
  projectId: string,
  boardId: string,
  columnId: string,
) {
  const response = await api.delete<ApiResponse<{ id: string }>>(
    `/projects/${projectId}/boards/${boardId}/columns/${columnId}`,
  )
  return response.data
}

export async function moveTaskApi(
  projectId: string,
  taskId: string,
  statusId: string,
  targetIndex: number,
) {
  const response = await api.patch<
    ApiResponse<{
      id: string
      position: number
      status: {
        id: string
        code: string
        name: string
        color?: string | null
        position?: number
      }
    }>
  >(`/projects/${projectId}/tasks/${taskId}/move`, { statusId, targetIndex })

  return response.data
}
