import { api } from '../../../lib/axios'

export type TimelineStatus = {
  id: string
  name: string
  code: string
  isDone?: boolean
  color?: string | null
  position?: number | null
}

export type TimelineUser = {
  id: string
  fullName: string
  avatarUrl?: string | null
}

export type TimelineItem = {
  id: string
  taskCode: string
  title: string
  startDate?: string | null
  dueDate?: string | null
  assignee?: TimelineUser | null
  status?: TimelineStatus | null
  priority?: {
    id: string
    name: string
    code: string
  } | null
  taskType?: {
    id: string
    name: string
    code: string
  } | null
}

export type ProjectTimeline = {
  project: {
    id: string
    name: string
    projectKey: string
  }
  statuses: TimelineStatus[]
  items: TimelineItem[]
}

export type TimelineResponse = {
  status_code: number
  error: string | null
  message: string
  data: ProjectTimeline
}

export type UpdateTimelineTaskStatusResponse = {
  status_code: number
  error: string | null
  message: string
  data: {
    id: string
    status: TimelineStatus
  }
}

export async function getTimelineApi(projectId: string) {
  const response = await api.get<TimelineResponse>(
    `/projects/${projectId}/timeline`,
  )

  return response.data
}

export async function updateTimelineTaskStatusApi(params: {
  projectId: string
  taskId: string
  statusId: string
}) {
  const response = await api.patch<UpdateTimelineTaskStatusResponse>(
    `/projects/${params.projectId}/tasks/${params.taskId}/status`,
    {
      statusId: params.statusId,
    },
  )

  return response.data
}