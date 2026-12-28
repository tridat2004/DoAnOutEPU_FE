import type { ApiResponse } from '../../auth/types/auth.types'

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface TaskMetaItem {
  id: string
  code: string
  name: string
}

export type TaskStatusItem = TaskMetaItem & {
  isDone?: boolean
  color?: string | null
  position?: number
}

export type TaskPriorityItem = TaskMetaItem & {
  weight?: number
}

export interface TaskUser {
  id: string
  email: string
  username: string
  fullName: string
  avatarUrl?: string | null
  isActive: boolean
}

export interface TaskParent {
  id: string
  taskCode: string
  title: string
}

export interface TaskItem {
  id: string
  taskCode: string
  title: string
  description?: string | null
  startDate?: string | null
  remainingHours?: number | null
  dueDate?: string | null
  estimatedHours?: number | null
  position: number
  createdAt: string
  updatedAt: string
  taskType: TaskMetaItem | null
  status: TaskStatusItem | null
  priority: TaskPriorityItem | null
  reporter: TaskUser | null
  assignee: TaskUser | null
  parentTask: TaskParent | null
}

export type TaskListResponse = ApiResponse<TaskItem[]> & {
  meta?: PaginationMeta
}
export type TaskDetailResponse = ApiResponse<TaskItem>

export type UpdateTaskPayload = {
  allowOverload?: boolean
  title?: string
  description?: string
  /** What the editor started from; the server refuses the save when someone else changed it since. */
  previousDescription?: string
  taskTypeId?: string
  priorityId?: string
  assigneeUserId?: string | null
  parentTaskId?: string | null
  startDate?: string | null
  remainingHours?: number | null
  dueDate?: string | null
  estimatedHours?: number | null
}

export type DeletedTaskItem = TaskItem & {
  deletedAt: string
  deletedBy: TaskUser | null
}

export type DeletedTaskListResponse = ApiResponse<DeletedTaskItem[]> & {
  meta?: PaginationMeta
}

export type TaskActionResponse = ApiResponse<{
  id: string
  taskCode: string
  deletedBy?: string
  restoredBy?: string
}>
export type TaskSummaryItem = {
  id: string
  taskCode: string
  title: string
  description?: string | null
  startDate?: string | null
  remainingHours?: number | null
  dueDate?: string | null
  estimatedHours?: number | null
  status?: {
    id: string
    code: string
    name: string
    color?: string | null
    position?: number
  } | null
  priority?: {
    id: string
    code: string
    name: string
    weight?: number
  } | null
  assignee?: {
    id: string
    fullName: string
    avatarUrl?: string | null
  } | null
  reporter?: {
    id: string
    fullName: string
  } | null
}

export type CreateTaskPayload = {
  allowOverload?: boolean
  title: string
  statusId: string
  description?: string
  taskTypeId?: string
  priorityId?: string
  assigneeUserId?: string
  parentTaskId?: string
  startDate?: string | null
  remainingHours?: number | null
  dueDate?: string
  estimatedHours?: number
}

export type CreateTaskResponse = {
  status_code: number
  message: string
  error: string | null
  data: {
    id: string
    taskCode: string
    title: string
    description?: string | null
    startDate?: string | null
  remainingHours?: number | null
  dueDate?: string | null
    estimatedHours?: number | null
    project: {
      id: string
      name: string
      projectKey: string
    }
    taskType?: {
      id: string
      code: string
      name: string
    } | null
    status?: {
      id: string
      code: string
      name: string
      color?: string | null
      position?: number
    } | null
    priority?: {
      id: string
      code: string
      name: string
      weight?: number
    } | null
    reporter?: {
      id: string
      fullName: string
    } | null
    assignee?: {
      id: string
      fullName: string
      avatarUrl?: string | null
    } | null
  }
}


export type TaskCommentsResponse = ApiResponse<TaskCommentItem[]>

export type CreateTaskCommentPayload = {
  content: string
}

export type TaskHistoryItem = {
  id: string
  fieldName: string
  oldValue?: string | null
  newValue?: string | null
  createdAt: string
  changedBy: TaskUser
}

export type TaskHistoriesResponse = ApiResponse<TaskHistoryItem[]>

export type TaskTypeListResponse = ApiResponse<TaskMetaItem[]>
export type TaskStatusListResponse = ApiResponse<TaskStatusItem[]>
export type TaskPriorityListResponse = ApiResponse<TaskPriorityItem[]>

export type ProjectMemberRole = {
  id: string
  code: string
  name: string
}

export type ProjectMemberItem = {
  id: string
  user: TaskUser
  role: ProjectMemberRole
  joinedAt: string
}

export type ProjectMembersResponse = ApiResponse<ProjectMemberItem[]>

export type CreateTaskCommentResponse = ApiResponse<TaskCommentItem>

export type TaskActivityItem = {
  id: string
  actionType: string
  targetType?: string | null
  targetId?: string | null
  message: string
  metadata?: Record<string, unknown> | null
  actor: TaskUser | null
  project?: {
    id: string
    name: string
    projectKey: string
  } | null
  createdAt: string
}

export type TaskActivitiesResponse = ApiResponse<TaskActivityItem[]> & {
  meta?: PaginationMeta
}

export type TaskCommentReactionSummary = {
  emoji: string
  count: number
  reactedByMe: boolean
}

export type TaskCommentAttachment = {
  id: string
  fileName: string
  fileUrl: string
  mimeType?: string | null
  sizeBytes?: number | null
}

export type TaskCommentItem = {
  id: string
  content: string
  createdAt: string
  updatedAt?: string | null
  author: {
    id: string
    email?: string
    username?: string
    fullName: string
    avatarUrl?: string | null
  }
  attachments?: TaskCommentAttachment[]
  reactions?: TaskCommentReactionSummary[]
}

export type TaskAttachmentItem = {
  id: string
  fileName: string
  fileUrl: string
  mimeType?: string | null
  sizeBytes?: number | null
  createdAt?: string
  uploadedBy?: {
    id: string
    email?: string
    username?: string
    fullName: string
    avatarUrl?: string | null
  } | null
}

export type TaskAttachmentsResponse = ApiResponse<TaskAttachmentItem[]>
export type CreateTaskAttachmentsResponse = ApiResponse<TaskAttachmentItem[]>
export type DeleteTaskAttachmentResponse = ApiResponse<{ id: string }>
