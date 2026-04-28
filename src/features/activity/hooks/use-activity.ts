import { useQuery } from '@tanstack/react-query'
import { getActivitiesApi, getProjectActivitiesApi } from '../api/activity.api'

export function useActivities(params?: {
  page?: number
  limit?: number
  actionType?: string
}) {
  return useQuery({
    queryKey: ['activity', params],
    queryFn: () => getActivitiesApi(params),
  })
}

export function useProjectActivities(
  projectId?: string,
  params?: {
    page?: number
    limit?: number
    actionType?: string
  },
) {
  return useQuery({
    queryKey: ['project-activity', projectId, params],
    queryFn: () => getProjectActivitiesApi(projectId!, params),
    enabled: !!projectId,
  })
}