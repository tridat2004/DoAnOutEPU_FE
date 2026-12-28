import { useEffect, useRef } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocation } from 'react-router-dom'
import { api } from '../../../lib/axios'
import { showSuccess } from '../../../lib/toast'
import { profileError } from '../../profile/profile.api'

type Preference = { type: string; inApp: boolean; email: boolean }
type Settings = { emailAvailable: boolean; items: Preference[] }

const LABELS: Record<string, string> = {
  task_assigned: 'A task is assigned to me',
  task_deadline_changed: 'The deadline of my task changes',
  task_due_soon: 'My task is due today or tomorrow',
  task_overdue: 'My task is overdue',
  task_completed: 'A task I created is finished',
  task_commented: 'Someone comments on my task',
  task_mentioned: 'Someone mentions me',
  project_member_added: 'I am added to a project',
  project_invitation_accepted: 'Someone accepts my invitation',
}
const URL = '/notifications/preferences'
const KEY = ['notification-preferences']

export function NotificationSettings() {
  const client = useQueryClient()
  const { hash, key: visit } = useLocation()
  const section = useRef<HTMLElement>(null)
  const query = useQuery({ queryKey: KEY, queryFn: async () => (await api.get<{ data: Settings }>(URL)).data.data, retry: false })
  const save = useMutation({
    scope: { id: 'notification-preferences' },
    mutationFn: (item: Preference) => api.put(URL, item),
    onMutate: async (item) => {
      await client.cancelQueries({ queryKey: KEY })
      client.setQueryData<Settings>(KEY, (old) => old && { ...old, items: old.items.map((other) => other.type === item.type ? item : other) })
    },
    onSuccess: () => showSuccess('Notification settings saved.'),
    onError: () => void client.invalidateQueries({ queryKey: KEY }),
  })
  const ready = query.isSuccess
  // `visit` changes on every click, so the link in the notification list also works when this page is already open.
  useEffect(() => {
    const target = section.current
    const page = target?.closest('main')?.firstElementChild
    if (!ready || hash !== '#notifications' || !target || !page) return
    // The rest of the profile is still loading above and would push this section away again.
    const observer = new ResizeObserver(() => target.scrollIntoView({ block: 'start' }))
    observer.observe(page)
    const settled = setTimeout(() => observer.disconnect(), 1500)
    return () => { clearTimeout(settled); observer.disconnect() }
  }, [ready, hash, visit])

  return <section ref={section} id="notifications" aria-label="Notification settings" className="min-w-0 self-start rounded-2xl border border-slate-200 bg-white p-4 sm:p-8">
    <h2 className="text-lg font-semibold">Notifications</h2>
    <p className="mb-5 mt-2 text-sm leading-6 text-slate-500">Choose what you hear about and where. Changes are saved right away.</p>
    {query.isPending && <p role="status" className="text-sm text-slate-500">Loading...</p>}
    {query.isError && <p role="alert" className="text-sm text-red-700">Unable to load your settings. <button type="button" onClick={() => void query.refetch()} className="underline">Retry</button></p>}
    {query.data && <>
      {!query.data.emailAvailable && <p className="mb-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">Email is not set up on this system yet.</p>}
      <table className="w-full text-sm">
        <thead><tr className="text-slate-500"><th className="pb-2 text-left font-medium">Tell me when</th><th className="w-16 pb-2 font-medium">In app</th><th className="w-16 pb-2 font-medium">Email</th></tr></thead>
        <tbody className="divide-y divide-slate-100">{query.data.items.map((item) => {
          const label = LABELS[item.type] ?? item.type
          return <tr key={item.type}>
            <td className="py-3 pr-2 text-slate-800">{label}</td>
            <td className="text-center"><input type="checkbox" aria-label={`${label}: in app`} checked={item.inApp} onChange={() => save.mutate({ ...item, inApp: !item.inApp })} className="h-4 w-4" /></td>
            <td className="text-center"><input type="checkbox" aria-label={`${label}: email`} checked={item.email} disabled={!query.data.emailAvailable && !item.email} onChange={() => save.mutate({ ...item, email: !item.email })} className="h-4 w-4 disabled:opacity-40" /></td>
          </tr>
        })}</tbody>
      </table>
    </>}
    {save.error && <p role="alert" className="mt-3 text-sm text-red-700">{profileError(save.error)}</p>}
  </section>
}
