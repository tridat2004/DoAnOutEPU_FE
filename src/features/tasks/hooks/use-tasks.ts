import { confirmCapacity } from '../../capacity/capacity.api'
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import {
    createTaskApi,
    createTaskCommentApi,
    getProjectMembersForTaskApi,
    getTaskCommentsApi,
    getTaskDetailApi,
    getTaskHistoriesApi,
    getTaskPrioritiesApi,
    getTaskStatusesApi,
    getTasksApi,
    getTaskTypesApi,
    updateTaskApi,
    getTaskActivitiesApi,
    updateTaskCommentApi,
    deleteTaskCommentApi,
    removeTaskCommentReactionApi,
    addTaskCommentReactionApi,
    getTaskAttachments,
    createTaskAttachments,
    deleteTaskAttachment,
    deleteTaskApi,
    getDeletedTasksApi,
    restoreTaskApi,
} from '../api/tasks.api'
import type { DeletedTaskListParams, TaskListParams } from '../api/tasks.api'
import type { CreateTaskPayload, UpdateTaskPayload } from '../types/task.types'

function invalidateProjectTaskQueries(queryClient: QueryClient, projectId: string) {
    void queryClient.invalidateQueries({ queryKey: ['tasks', projectId] })
    void queryClient.invalidateQueries({ queryKey: ['deleted-tasks', projectId] })
    void queryClient.invalidateQueries({ queryKey: ['board', projectId] })
    void queryClient.invalidateQueries({ queryKey: ['timeline', projectId] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard', projectId] })
            void queryClient.invalidateQueries({ queryKey: ['capacity-summary'] })
            void queryClient.invalidateQueries({ queryKey: ['member-suggestions'] })
    void queryClient.invalidateQueries({ queryKey: ['activity'] })
    void queryClient.invalidateQueries({ queryKey: ['project-activity', projectId] })
}

export function useTasks(
    projectId?: string,
    params?: TaskListParams,
) {
    return useQuery({
        queryKey: ['tasks', projectId, params],
        queryFn: () => getTasksApi(projectId!, params),
        // Keep the list on screen while searching or paging, but never show another project's tasks.
        placeholderData: (previous, query) => query?.queryKey[1] === projectId ? previous : undefined,
        enabled: !!projectId,
    })
}

export function useTaskDetail(projectId?: string, taskId?: string) {
    return useQuery({
        queryKey: ['task-detail', projectId, taskId],
        queryFn: () => getTaskDetailApi(projectId!, taskId!),
        enabled: !!projectId && !!taskId,
    })
}

export function useCreateTask(projectId: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: CreateTaskPayload) => confirmCapacity(allowOverload => createTaskApi(projectId, {...payload,allowOverload})),
        onSuccess: () => {
            invalidateProjectTaskQueries(queryClient, projectId)
        },
    })
}

export function useUpdateTask(projectId: string, taskId: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: UpdateTaskPayload) => confirmCapacity(allowOverload => updateTaskApi(projectId, taskId, {...payload,allowOverload})),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tasks', projectId] })
            queryClient.invalidateQueries({ queryKey: ['task-detail', projectId, taskId] })
            queryClient.invalidateQueries({ queryKey: ['task-histories', projectId, taskId] })
            queryClient.invalidateQueries({ queryKey: ['board', projectId] })
            queryClient.invalidateQueries({ queryKey: ['timeline', projectId] })
            queryClient.invalidateQueries({ queryKey: ['dashboard', projectId] })
            void queryClient.invalidateQueries({ queryKey: ['capacity-summary'] })
            void queryClient.invalidateQueries({ queryKey: ['member-suggestions'] })
        },
    })
}

export function useDeletedTasks(projectId?: string, params?: DeletedTaskListParams) {
    return useQuery({
        queryKey: ['deleted-tasks', projectId, params],
        queryFn: () => getDeletedTasksApi(projectId!, params),
        // Keep the list on screen while searching or paging, but never show another project's tasks.
        placeholderData: (previous, query) => query?.queryKey[1] === projectId ? previous : undefined,
        enabled: Boolean(projectId),
    })
}

export function useDeleteTask(projectId: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (taskId: string) => deleteTaskApi(projectId, taskId),
        onSuccess: (_response, taskId) => {
            queryClient.removeQueries({ queryKey: ['task-detail', projectId, taskId] })
            invalidateProjectTaskQueries(queryClient, projectId)
        },
    })
}

export function useRestoreTask(projectId: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (taskId: string) => restoreTaskApi(projectId, taskId),
        onSuccess: () => invalidateProjectTaskQueries(queryClient, projectId),
    })
}

export function useTaskComments(projectId?: string, taskId?: string) {
    return useQuery({
        queryKey: ['task-comments', projectId, taskId],
        queryFn: () => getTaskCommentsApi(projectId!, taskId!),
        enabled: !!projectId && !!taskId,
    })
}

export function useCreateTaskComment(projectId: string, taskId: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: FormData) =>
            createTaskCommentApi(projectId, taskId, payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['task-comments', projectId, taskId] })
            queryClient.invalidateQueries({ queryKey: ['task-histories', projectId, taskId] })
            queryClient.invalidateQueries({ queryKey: ['dashboard', projectId] })
            void queryClient.invalidateQueries({ queryKey: ['capacity-summary'] })
            void queryClient.invalidateQueries({ queryKey: ['member-suggestions'] })
            queryClient.invalidateQueries({ queryKey: ['activity'] })
            queryClient.invalidateQueries({ queryKey: ['project-activity', projectId] })
            queryClient.invalidateQueries({ queryKey: ['notifications'] })
            queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] })
        },
    })
}

export function useTaskHistories(projectId?: string, taskId?: string) {
    return useQuery({
        queryKey: ['task-histories', projectId, taskId],
        queryFn: () => getTaskHistoriesApi(projectId!, taskId!),
        enabled: !!projectId && !!taskId,
    })
}

export function useTaskTypes() {
    return useQuery({
        queryKey: ['task-types'],
        queryFn: getTaskTypesApi,
    })
}

export function useTaskStatuses() {
    return useQuery({
        queryKey: ['task-statuses'],
        queryFn: getTaskStatusesApi,
    })
}

export function useTaskPriorities() {
    return useQuery({
        queryKey: ['task-priorities'],
        queryFn: getTaskPrioritiesApi,
    })
}

export function useProjectMembersForTask(projectId?: string) {
    return useQuery({
        queryKey: ['project-members-for-task', projectId],
        queryFn: () => getProjectMembersForTaskApi(projectId!),
        enabled: !!projectId,
    })
}

export function useTaskActivities(projectId?: string, taskId?: string) {
    return useQuery({
        queryKey: ['task-activities', projectId, taskId],
        queryFn: () => getTaskActivitiesApi(projectId!, taskId!),
        enabled: !!projectId && !!taskId,
    })
}

export function useUpdateTaskComment(projectId: string, taskId: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: { commentId: string; content: string }) =>
            updateTaskCommentApi(projectId, taskId, payload.commentId, {
                content: payload.content,
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['task-comments', projectId, taskId] })
            queryClient.invalidateQueries({ queryKey: ['task-histories', projectId, taskId] })
        },
    })
}

export function useDeleteTaskComment(projectId: string, taskId: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (commentId: string) =>
            deleteTaskCommentApi(projectId, taskId, commentId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['task-comments', projectId, taskId] })
            queryClient.invalidateQueries({ queryKey: ['task-histories', projectId, taskId] })
        },
    })
}

export function useAddTaskCommentReaction(projectId: string, taskId: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: { commentId: string; emoji: string }) =>
            addTaskCommentReactionApi(projectId, taskId, payload.commentId, {
                emoji: payload.emoji,
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['task-comments', projectId, taskId],
            })
        },
    })
}

export function useRemoveTaskCommentReaction(projectId: string, taskId: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: { commentId: string; emoji: string }) =>
            removeTaskCommentReactionApi(
                projectId,
                taskId,
                payload.commentId,
                payload.emoji,
            ),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['task-comments', projectId, taskId],
            })
        },
    })
}

export function useTaskAttachments(projectId?: string, taskId?: string) {
    return useQuery({
        queryKey: ['task-attachments', projectId, taskId],
        queryFn: () => getTaskAttachments(projectId!, taskId!),
        enabled: Boolean(projectId && taskId),
    })
}

export function useCreateTaskAttachments(projectId: string, taskId: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (formData: FormData) =>
            createTaskAttachments(projectId, taskId, formData),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: ['task-attachments', projectId, taskId],
            })
        },
    })
}

export function useDeleteTaskAttachment(projectId: string, taskId: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (attachmentId: string) =>
            deleteTaskAttachment(projectId, taskId, attachmentId),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: ['task-attachments', projectId, taskId],
            })
        },
    })
}
