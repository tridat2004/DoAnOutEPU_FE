import { api } from '../../../lib/axios'
import type {
  ApiResponse,
  AuthUser,
  LoginPayload,
} from '../types/auth.types'

export async function loginApi(payload: LoginPayload) {
  const response = await api.post<ApiResponse<AuthUser>>('/auth/login', payload)
  return response.data
}

export async function getMeApi(){
    const response = await api.get<ApiResponse<AuthUser>>('/auth/me')
    return response.data
}

export async function logoutApi(){
    const response = await api.post<ApiResponse<null>>('/auth/logout')
    return response.data
}

export async function refreshApi(){
    const response = await api.post('/auth/refresh')
    return response.data
}

export async function forgotPasswordApi(email: string) {
    await api.post('/auth/forgot-password', { email })
}

export async function resetPasswordApi(payload: { token: string; newPassword: string }) {
    await api.post('/auth/reset-password', payload)
}

export async function changePasswordApi(payload: { currentPassword: string; newPassword: string }) {
    await api.post('/auth/change-password', payload)
}
