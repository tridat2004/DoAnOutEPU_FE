import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/axios'

export type Label = { id: string; name: string; color: string }
type Data<T> = { data: T }

export const useLabels = (projectId: string) => useQuery({
  queryKey: ['labels', projectId],
  queryFn: async () => (await api.get<Data<Label[]>>(`/projects/${projectId}/labels`)).data.data,
})
export const useTaskLabels = (projectId: string, taskId: string) => useQuery({
  queryKey: ['task-labels', projectId, taskId],
  queryFn: async () => (await api.get<Data<Label[]>>(`/projects/${projectId}/tasks/${taskId}/labels`)).data.data,
})

function useRefreshLabels(projectId: string) {
  const client = useQueryClient()
  return () => { for (const key of ['labels', 'task-labels', 'board']) void client.invalidateQueries({ queryKey: [key, projectId] }) }
}

/** Creates a label, or changes the one with this `id`. */
export const useSaveLabel = (projectId: string) => useMutation({
  mutationFn: ({ id, ...body }: { id?: string; name: string; color: string }) => id
    ? api.patch(`/projects/${projectId}/labels/${id}`, body)
    : api.post(`/projects/${projectId}/labels`, body),
  onSuccess: useRefreshLabels(projectId),
})
export const useDeleteLabel = (projectId: string) => useMutation({
  mutationFn: (id: string) => api.delete(`/projects/${projectId}/labels/${id}`),
  onSettled: useRefreshLabels(projectId),
})

export function useSetTaskLabels(projectId: string, taskId: string) {
  const client = useQueryClient()
  const refresh = useRefreshLabels(projectId)
  const key = ['task-labels', projectId, taskId]
  return useMutation({
    // Quick clicks are saved one after another, so the last one wins on the server too.
    scope: { id: key.join() },
    mutationFn: (labels: Label[]) => api.put(`/projects/${projectId}/tasks/${taskId}/labels`, { labelIds: labels.map((label) => label.id) }),
    onMutate: async (labels) => {
      await client.cancelQueries({ queryKey: key })
      client.setQueryData(key, labels)
    },
    onSettled: () => { if (client.isMutating({ predicate: (m) => m.options.scope?.id === key.join() }) <= 1) refresh() },
  })
}
