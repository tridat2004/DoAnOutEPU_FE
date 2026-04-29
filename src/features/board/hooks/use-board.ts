import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getBoardApi, updateTaskStatusApi } from '../api/board.api'
import type { TaskDetailResponse } from '../../tasks/types/task.types'

export function useBoard(projectId?: string) {
  return useQuery({
    queryKey: ['board', projectId],
    queryFn: () => getBoardApi(projectId!),
    enabled: !!projectId,
  })
}

export function useUpdateTaskStatus(projectId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      taskId,
      statusId,
    }: {
      taskId: string
      statusId: string
    }) => updateTaskStatusApi(projectId, taskId, statusId),
    onSuccess: (response, variables) => {
      queryClient.setQueryData<TaskDetailResponse>(
        ['task-detail', projectId, variables.taskId],
        (previous) => {
          if (!previous?.data) return previous

          return {
            ...previous,
            data: {
              ...previous.data,
              status: response.data.status,
            },
          }
        },
      )
      queryClient.invalidateQueries({ queryKey: ['board', projectId] })
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] })
      queryClient.invalidateQueries({
        queryKey: ['task-detail', projectId, variables.taskId],
      })
      queryClient.invalidateQueries({
        queryKey: ['task-histories', projectId, variables.taskId],
      })
      queryClient.invalidateQueries({ queryKey: ['timeline', projectId] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', projectId] })
    },
  })
}
