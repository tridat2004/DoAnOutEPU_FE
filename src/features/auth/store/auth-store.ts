import { create } from 'zustand'
import { queryClient } from '../../../app/query-client'
import type { AuthUser } from '../types/auth.types'

type AuthState = {
    user: AuthUser | null
    isAuthenticated: boolean
    isBootstrapping: boolean
    setUser: (user: AuthUser | null) => void
    setBootstrapping: (value: boolean) => void
    clearAuth: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    isAuthenticated: false,
    isBootstrapping: true,

    // A different account must never see the previous account's cached data (permissions, tasks...).
    setUser: (user) =>
        set((state) => {
            if (state.user && state.user.id !== user?.id) queryClient.clear()
            return { user, isAuthenticated: !!user }
        }),

    setBootstrapping: (value) =>
        set({ isBootstrapping: value }),

    clearAuth: () => {
        queryClient.clear()
        set({ user: null, isAuthenticated: false })
    },
}))