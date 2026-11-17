export interface ApiResponse<T> {
    status_code: number,
    message: string,
    error: string | null,
    data: T,
    meta? :{
        page: number
        limit: number
        total: number
        totalPages: number
    }
}

export interface AuthUser {
    id: string,
    email: string,
    username: string,
    fullName?: string,
    isActive: boolean,
    systemRole: 'ADMIN' | 'USER',
    systemPermissions?: string[],
    projectAccess?: Array<{
        projectId: string
        role: {
            id: string
            code: string
            name: string
        }
        permissions: string[]
    }>,
}

export interface LoginPayload {
    email: string,
    password: string,
}

export type MeResponse = AuthUser
