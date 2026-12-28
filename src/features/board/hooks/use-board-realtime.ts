import { useCallback, useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { getNotificationSocket } from '../../../lib/socket'

/** One action can produce several events (own save, bulk assign), so they are folded into one refetch. */
const SETTLE_MS = 250

/**
 * Refetches the board when someone else changes it. While `paused` (a card is being dragged or its move
 * is being saved) nothing may replace the columns, so the refetch waits until that ends.
 */
export function useBoardRealtime(projectId: string, paused: boolean) {
  const queryClient = useQueryClient()
  const pausedRef = useRef(paused)
  const changedRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const refreshSoon = useCallback(() => {
    changedRef.current = true
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      if (pausedRef.current || !changedRef.current) return
      changedRef.current = false
      void queryClient.invalidateQueries({ queryKey: ['boards', projectId] })
      for (const key of ['board', 'labels', 'task-labels', 'task-checklist']) void queryClient.invalidateQueries({ queryKey: [key, projectId] })
    }, SETTLE_MS)
  }, [projectId, queryClient])

  useEffect(() => {
    pausedRef.current = paused
    if (!paused) {
      if (changedRef.current) refreshSoon()
      return
    }
    // A refetch already on its way would land in the middle of the drag: drop it and ask again afterwards.
    if (queryClient.isFetching({ queryKey: ['board', projectId] })) {
      changedRef.current = true
      void queryClient.cancelQueries({ queryKey: ['board', projectId] })
    }
  }, [paused, projectId, queryClient, refreshSoon])

  useEffect(() => {
    if (!projectId) return
    const socket = getNotificationSocket()
    let joinedBefore = false

    const join = () => {
      socket.emit('board:join', { projectId })
      // Changes made while disconnected were missed.
      if (joinedBefore) refreshSoon()
      joinedBefore = true
    }
    const onChanged = (event: { projectId: string }) => { if (event.projectId === projectId) refreshSoon() }

    if (socket.connected) join()
    socket.on('connect', join)
    socket.on('board:changed', onChanged)

    return () => {
      socket.off('connect', join)
      socket.off('board:changed', onChanged)
      if (socket.connected) socket.emit('board:leave', { projectId })
      clearTimeout(timerRef.current)
      changedRef.current = false
    }
  }, [projectId, refreshSoon])
}
