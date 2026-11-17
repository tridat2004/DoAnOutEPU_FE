import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { TaskDetailResponse } from '../../tasks/types/task.types'
import {
  createBoardApi,
  createBoardColumnApi,
  deleteBoardApi,
  deleteBoardColumnApi,
  getBoardApi,
  getBoardsApi,
  moveTaskApi,
  reorderBoardColumnsApi,
  updateBoardApi,
  updateBoardColumnApi,
  type BoardColumnPayload,
} from '../api/board.api'

export function useBoards(projectId?: string) {
  return useQuery({
    queryKey: ['boards', projectId],
    queryFn: () => getBoardsApi(projectId!),
    enabled: !!projectId,
  })
}

export function useBoard(projectId?: string, boardId?: string) {
  return useQuery({
    queryKey: ['board', projectId, boardId ?? 'default'],
    queryFn: () => getBoardApi(projectId!, boardId),
    enabled: !!projectId,
  })
}

function useRefreshBoards(projectId: string) {
  const queryClient = useQueryClient()

  return () => {
    void queryClient.invalidateQueries({ queryKey: ['boards', projectId] })
    void queryClient.invalidateQueries({ queryKey: ['board', projectId] })
  }
}

export function useCreateBoard(projectId: string) {
  const refresh = useRefreshBoards(projectId)
  return useMutation({
    mutationFn: (name: string) => createBoardApi(projectId, name),
    onSuccess: refresh,
  })
}

export function useUpdateBoard(projectId: string) {
  const refresh = useRefreshBoards(projectId)
  return useMutation({
    mutationFn: ({ boardId, name }: { boardId: string; name: string }) =>
      updateBoardApi(projectId, boardId, name),
    onSuccess: refresh,
  })
}

export function useDeleteBoard(projectId: string) {
  const refresh = useRefreshBoards(projectId)
  return useMutation({
    mutationFn: (boardId: string) => deleteBoardApi(projectId, boardId),
    onSuccess: refresh,
  })
}

export function useCreateBoardColumn(projectId: string) {
  const refresh = useRefreshBoards(projectId)
  return useMutation({
    mutationFn: ({ boardId, payload }: { boardId: string; payload: BoardColumnPayload }) =>
      createBoardColumnApi(projectId, boardId, payload),
    onSuccess: refresh,
  })
}

export function useUpdateBoardColumn(projectId: string) {
  const refresh = useRefreshBoards(projectId)
  return useMutation({
    mutationFn: ({
      boardId,
      columnId,
      payload,
    }: {
      boardId: string
      columnId: string
      payload: Partial<BoardColumnPayload>
    }) => updateBoardColumnApi(projectId, boardId, columnId, payload),
    onSuccess: refresh,
  })
}

export function useReorderBoardColumns(projectId: string) {
  const refresh = useRefreshBoards(projectId)
  return useMutation({
    mutationFn: ({ boardId, columnIds }: { boardId: string; columnIds: string[] }) =>
      reorderBoardColumnsApi(projectId, boardId, columnIds),
    onSuccess: refresh,
  })
}

export function useDeleteBoardColumn(projectId: string) {
  const refresh = useRefreshBoards(projectId)
  return useMutation({
    mutationFn: ({ boardId, columnId }: { boardId: string; columnId: string }) =>
      deleteBoardColumnApi(projectId, boardId, columnId),
    onSuccess: refresh,
  })
}

export function useMoveTask(projectId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      taskId,
      statusId,
      targetIndex,
    }: {
      taskId: string
      statusId: string
      targetIndex: number
    }) => moveTaskApi(projectId, taskId, statusId, targetIndex),
    onSuccess: (response, variables) => {
      queryClient.setQueryData<TaskDetailResponse>(
        ['task-detail', projectId, variables.taskId],
        (previous) => {
          if (!previous?.data) return previous

          return {
            ...previous,
            data: { ...previous.data, status: response.data.status },
          }
        },
      )
      void queryClient.invalidateQueries({ queryKey: ['board', projectId] })
      void queryClient.invalidateQueries({ queryKey: ['tasks', projectId] })
      void queryClient.invalidateQueries({
        queryKey: ['task-detail', projectId, variables.taskId],
      })
      void queryClient.invalidateQueries({
        queryKey: ['task-histories', projectId, variables.taskId],
      })
      void queryClient.invalidateQueries({ queryKey: ['timeline', projectId] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard', projectId] })
    },
  })
}
