import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getTimelineApi,
  updateTimelineTaskStatusApi,
} from '../api/timeline.api'

export function timelineQueryKey(projectId: string) {
  return ['timeline', projectId] as const
}

export function useTimeline(projectId: string) {
  return useQuery({
    queryKey: timelineQueryKey(projectId),
    queryFn: () => getTimelineApi(projectId),
    enabled: Boolean(projectId),
  })
}

export function useUpdateTimelineTaskStatus(projectId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: { taskId: string; statusId: string }) =>
      updateTimelineTaskStatusApi({
        projectId,
        taskId: payload.taskId,
        statusId: payload.statusId,
      }),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: timelineQueryKey(projectId),
      })
    },
  })
}