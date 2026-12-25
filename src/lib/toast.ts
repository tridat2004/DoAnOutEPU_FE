import { create } from 'zustand'

type ToastState = { toast: { id: number; message: string } | null }

export const useToastStore = create<ToastState>(() => ({ toast: null }))

let lastId = 0

/** Confirms a finished action in the corner of the screen. Errors stay next to the form instead. */
export const showSuccess = (message: string) => useToastStore.setState({ toast: { id: ++lastId, message } })

export const dismissToast = () => useToastStore.setState({ toast: null })
