import { api } from '../../../lib/axios'

export interface ActivityActor {
    id: string
    email: string
    username: string
    fullName: string
    avatarUrl?: string | null
}

export interface ActivityProject {
    id: string
    name: string
    projectKey: string
}

export interface ActivityItem {
    id: string
    actionType: string
    targetType: string| null
    targetId?: string| null
    message: string
    metadata?: Record<string, unknown> | null
    actor: ActivityActor | null
    project: ActivityProject | null
    createdAt: string
}

export interface ActivityListResponse {
    status_code: number
    message: string
    error: string | null
    data: ActivityItem[]
    meta: {
        page: number
        limit: number
        total: number
        totalPages: number
        hasNextPage: boolean
        hasPreviousPage: boolean
    }
}

export async function getActivitiesApi(params?: {
    page?: number
    limit?: number
    actionType?: string
}){
    const response = await api.get<ActivityListResponse>('/activity', {params})
    return response.data;
}

export async function getProjectActivitiesApi(projectId: string, params?:{
    page?: number
    limit?: number
    actionType?: string
}){
    const response = await api.get<ActivityListResponse>(`/projects/${projectId}/activity`, {params});
    return response.data
}