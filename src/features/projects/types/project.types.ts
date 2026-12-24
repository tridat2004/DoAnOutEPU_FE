import type { ApiResponse } from '../../auth/types/auth.types'

export interface PaginationMeta{
    page: number
    limit: number
    total: number
    totalPages: number
}

export type ProjectStatus = 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED'

export interface ProjectOwner{
    id: string
    email: string
    username: string
    fullName: string
    avatarUrl?: string | null
    isActive?: boolean
}

export interface ProjectItem{
    id: string
    createdAt?: string
    updatedAt?: string
    name: string
    projectKey: string
    description?: string | null
    owner?: ProjectOwner | null
    startDate?: string | null
    endDate?: string | null
    status?: ProjectStatus
    archivedAt?: string | null
    /** Only in the project list. */
    taskProgress?: { total: number; done: number; overdue: number }
    myRole?: {
        id: string | null
        code: string
        name: string
    }
    myPermissions?: string[]
}

export type ProjectListResponse = ApiResponse<ProjectItem[]> & {
    meta?: PaginationMeta
}

export type ProjectDetailResponse = ApiResponse<ProjectItem>

export interface CreateProjectPayload {
    name: string
    projectKey : string
    description? : string
    startDate?: string
    endDate?: string
    status?: ProjectStatus
}

export interface UpdateProjectPayload {
    name?: string
    description?: string
    startDate?: string | null
    endDate?: string | null
    status?: ProjectStatus
}

export type DeletedProjectItem = ProjectItem & {
    deletedAt: string
    deletedBy: ProjectOwner | null
}

export type DeletedProjectListResponse = ApiResponse<DeletedProjectItem[]> & {
    meta?: PaginationMeta
}

export type ProjectActionResponse = ApiResponse<{
    id?: string
    projectId?: string
    userId?: string
    archivedAt?: string | null
    deletedBy?: string
    restoredBy?: string
}>

export interface ProjectMemberRole{
    id : string | null
    code : string
    name: string
}

export interface ProjectMemberUser{
    skills?: { id: string; skillName: string; level: number }[]
    id: string
    email: string
    username : string
    fullName: string
    avatarUrl?: string | null
    isActive: boolean
}

export interface ProjectMember {
    id: string
    user: ProjectMemberUser
    role: ProjectMemberRole
    joinedAt: string
}

export type ProjectMembersReponse = ApiResponse<ProjectMember[]>

export interface AddProjectMemberPayload {
    userId: string
    roleId: string
}

export interface UpdateProjectMemberPayload {
    roleId: string
}

export interface RoleItem{
    id: string
    code: string
    name: string
}

export type RolesResponse = ApiResponse<RoleItem[]>

export interface UserOption{
    id: string
    email: string
    username: string
    fullName: string
    avatarUrl?: string | null
    isActive: boolean
}
export type UserOptionResponse = ApiResponse<UserOption[]>
