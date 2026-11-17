import { api } from '../../../lib/axios'
import type {
    CreateTaskCommentResponse,
    CreateTaskPayload,
    DeletedTaskListResponse,
    ProjectMembersResponse,
    TaskActivitiesResponse,
    TaskActionResponse,
    TaskCommentReactionSummary,
    TaskCommentsResponse,
    TaskDetailResponse,
    TaskHistoriesResponse,
    TaskListResponse,
    TaskPriorityListResponse,
    TaskStatusListResponse,
    TaskTypeListResponse,
    UpdateTaskPayload,
} from '../types/task.types'
import type {
  CreateTaskAttachmentsResponse,
  DeleteTaskAttachmentResponse,
  TaskAttachmentsResponse,
} from '../types/task.types'
type TaskCommentReactionResponse = {
  status_code: number
  message: string
  error: string | null
  data: {
    commentId: string
    reactions: TaskCommentReactionSummary[]
  }
}

export type TaskListParams = {
    page?: number
    limit?: number
    keyword?: string
    statusId?: string
    priorityId?: string
    assigneeUserId?: string
    dueFrom?: string
    dueTo?: string
    quickFilter?: 'my-tasks' | 'unassigned' | 'overdue'
}

export type DeletedTaskListParams = Pick<TaskListParams, 'page' | 'limit' | 'keyword'>

export async function getTasksApi(
    projectId: string,
    params?: TaskListParams,
) {
    const response = await api.get<TaskListResponse>(`/projects/${projectId}/tasks`, {
        params,
    })

    return response.data
}

export async function getDeletedTasksApi(projectId: string, params?: DeletedTaskListParams) {
    const response = await api.get<DeletedTaskListResponse>(
        `/projects/${projectId}/tasks/trash`,
        { params },
    )
    return response.data
}

export async function deleteTaskApi(projectId: string, taskId: string) {
    const response = await api.delete<TaskActionResponse>(
        `/projects/${projectId}/tasks/${taskId}`,
    )
    return response.data
}

export async function restoreTaskApi(projectId: string, taskId: string) {
    const response = await api.post<TaskActionResponse>(
        `/projects/${projectId}/tasks/${taskId}/restore`,
    )
    return response.data
}

export async function getTaskDetailApi(projectId: string, taskId: string) {
    const response = await api.get<TaskDetailResponse>(`/projects/${projectId}/tasks/${taskId}`)
    return response.data
}

export async function createTaskApi(projectId: string, payload: CreateTaskPayload) {
    const response = await api.post<TaskDetailResponse>(`/projects/${projectId}/tasks`, payload)
    return response.data
}

export async function updateTaskApi(projectId: string, taskId: string, payload: UpdateTaskPayload) {
    const response = await api.patch<TaskDetailResponse>(`/projects/${projectId}/tasks/${taskId}`, payload)
    return response.data
}

export async function getTaskCommentsApi(projectId: string, taskId: string) {
    const response = await api.get<TaskCommentsResponse>(`/projects/${projectId}/tasks/${taskId}/comments`);
    return response.data
}

export async function createTaskCommentApi(
    projectId: string,
    taskId: string,
    payload: FormData
) {
    const response = await api.post<CreateTaskCommentResponse>(
        `/projects/${projectId}/tasks/${taskId}/comments`,
        payload,
        {
            headers: {
                'Content-Type' : 'multipart/form-data',
            },
        }
    );
    return response.data
}

export async function getTaskHistoriesApi(projectId: string, taskId: string) {
    const response = await api.get<TaskHistoriesResponse>(`/projects/${projectId}/tasks/${taskId}/histories`)
    return response.data
}

export async function getTaskTypesApi() {
    const response = await api.get<TaskTypeListResponse>(`/task-meta/types`)
    return response.data
}

export async function getTaskStatusesApi() {
    const response = await api.get<TaskStatusListResponse>('/task-meta/statuses')
    return response.data
}

export async function getTaskPrioritiesApi() {
    const response = await api.get<TaskPriorityListResponse>('/task-meta/priorities')
    return response.data
}

export async function getProjectMembersForTaskApi(projectId: string) {
    const response = await api.get<ProjectMembersResponse>(
        `/projects/${projectId}/members`,
    )
    return response.data
}
export async function getTaskActivitiesApi(projectId: string, taskId: string) {
    const response = await api.get<TaskActivitiesResponse>(
        `/projects/${projectId}/activity`,
        {
            params: {
                page: 1,
                limit: 100,
            },
        },
    );

    const filtered = (response.data.data || []).filter((item) => {
        if (item.targetId === taskId) return true;

        const metadataTaskId =
            item.metadata && typeof item.metadata === 'object'
                ? (item.metadata.taskId as string | undefined)
                : undefined;

        return metadataTaskId === taskId;
    });

    return {
        ...response.data,
        data: filtered,
    };
}

export async function updateTaskCommentApi(projectId: string, taskId: string, commentId: string, payload: {content: string}){
    const response = await api.patch(`/projects/${projectId}/tasks/${taskId}/comments/${commentId}`, payload);
    return response.data;
}

export async function deleteTaskCommentApi(projectId: string, taskId: string, commentId: string){
    const response = await api.delete(`/projects/${projectId}/tasks/${taskId}/comments/${commentId}`);
    return response.data;
}

export async function addTaskCommentReactionApi(projectId: string, taskId: string, commentId: string, payload: {emoji: string}){
    const response = await api.post<TaskCommentReactionResponse>(`/projects/${projectId}/tasks/${taskId}/comments/${commentId}/reactions`, payload)
    return response.data;
}

export async function removeTaskCommentReactionApi(projectId: string, taskId: string, commentId: string , emoji: string){
    const response = await api.delete<TaskCommentReactionResponse>( `/projects/${projectId}/tasks/${taskId}/comments/${commentId}/reactions`,{params: {emoji}});
    return response.data;
}

export async function getTaskAttachments(projectId: string, taskId: string) {
  const response = await api.get<TaskAttachmentsResponse>(
    `/projects/${projectId}/tasks/${taskId}/attachments`,
  )

  return response.data
}

export async function createTaskAttachments(
  projectId: string,
  taskId: string,
  formData: FormData,
) {
  const response = await api.post<CreateTaskAttachmentsResponse>(
    `/projects/${projectId}/tasks/${taskId}/attachments`,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    },
  )

  return response.data
}

export async function deleteTaskAttachment(
  projectId: string,
  taskId: string,
  attachmentId: string,
) {
  const response = await api.delete<DeleteTaskAttachmentResponse>(
    `/projects/${projectId}/tasks/${taskId}/attachments/${attachmentId}`,
  )

  return response.data
}
