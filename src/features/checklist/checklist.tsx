import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ListChecks, Trash2 } from 'lucide-react'
import { api } from '../../lib/axios'
import { profileError } from '../profile/profile.api'

type Item = { id: string; title: string; isDone: boolean }

export function Checklist({ projectId, taskId, editable }: { projectId: string; taskId: string; editable: boolean }) {
  const url = `/projects/${projectId}/tasks/${taskId}/checklist`
  const key = ['task-checklist', projectId, taskId]
  const client = useQueryClient()
  const [title, setTitle] = useState('')
  const query = useQuery({ queryKey: key, queryFn: async () => (await api.get<{ data: Item[] }>(url)).data.data })
  const refresh = () => {
    void client.invalidateQueries({ queryKey: key })
    void client.invalidateQueries({ queryKey: ['board', projectId] })
  }
  const add = useMutation({ mutationFn: () => api.post(url, { title: title.trim() }), onSuccess: () => setTitle(''), onSettled: refresh })
  const update = useMutation({
    mutationFn: ({ id, ...changes }: Partial<Item> & { id: string }) => api.patch(`${url}/${id}`, changes),
    // Shown at once: ticking a box should not wait for the server.
    onMutate: async ({ id, ...changes }) => {
      await client.cancelQueries({ queryKey: key })
      client.setQueryData<Item[]>(key, (items) => items?.map((item) => item.id === id ? { ...item, ...changes } : item))
    },
    onSettled: refresh,
  })
  const remove = useMutation({ mutationFn: (id: string) => api.delete(`${url}/${id}`), onSettled: refresh })

  const items = query.data ?? []
  const done = items.filter((item) => item.isDone).length
  const error = add.error || update.error || remove.error
  const clearErrors = () => { add.reset(); update.reset(); remove.reset() }
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim() || add.isPending) return
    clearErrors()
    add.mutate()
  }
  if (!editable && query.data?.length === 0) return null

  return <section aria-label="Checklist" className="mb-8">
    <div className="mb-3 flex items-center gap-2"><ListChecks size={18} className="text-slate-700" /><h3 className="text-lg font-semibold text-slate-900">Checklist</h3>{items.length > 0 && <span className="ml-auto text-sm text-slate-500">{done}/{items.length} done</span>}</div>
    {items.length > 0 && <div role="progressbar" aria-label="Checklist progress" aria-valuenow={done} aria-valuemin={0} aria-valuemax={items.length} className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${done / items.length * 100}%` }} /></div>}
    {query.isPending && <p role="status" className="text-sm text-slate-500">Loading...</p>}
    {query.isError && <p role="alert" className="text-sm text-red-700">Unable to load the checklist. <button type="button" onClick={() => void query.refetch()} className="underline">Retry</button></p>}
    <ul className="space-y-1">{items.map((item) => <ChecklistRow key={item.id} item={item} editable={editable} onChange={(changes) => { clearErrors(); update.mutate({ id: item.id, ...changes }) }} onRemove={() => { clearErrors(); remove.mutate(item.id) }} />)}</ul>
    {editable && !query.isError && <form onSubmit={submit} className="mt-3 flex gap-2">
      <input aria-label="New checklist item" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={255} placeholder="Add an item..." className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-blue-500" />
      <button disabled={!title.trim() || add.isPending} className="rounded-lg bg-slate-100 px-4 text-sm font-medium text-slate-700 hover:bg-slate-200 disabled:opacity-50">Add item</button>
    </form>}
    {error && <p role="alert" className="mt-2 text-sm text-red-700">{profileError(error)}</p>}
  </section>
}

function ChecklistRow({ item, editable, onChange, onRemove }: { item: Item; editable: boolean; onChange: (changes: Partial<Item>) => void; onRemove: () => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  function save() {
    const next = draft?.trim()
    setDraft(null)
    if (next && next !== item.title) onChange({ title: next })
  }
  const text = `min-w-0 flex-1 break-words py-1 text-left text-sm ${item.isDone ? 'text-slate-400 line-through' : 'text-slate-800'}`
  return <li className="flex items-start gap-3 rounded-lg px-2 py-1 hover:bg-white">
    <input type="checkbox" aria-label={item.title} checked={item.isDone} disabled={!editable} onChange={() => onChange({ isDone: !item.isDone })} className="mt-1.5 h-4 w-4 shrink-0" />
    {draft !== null ? <input autoFocus aria-label="Item text" value={draft} maxLength={255} onChange={(event) => setDraft(event.target.value)} onBlur={save} onKeyDown={(event) => {
      if (event.key === 'Enter') save()
      // Leaves the edit, not the whole task window.
      if (event.key === 'Escape') { event.stopPropagation(); setDraft(null) }
    }} className="h-8 min-w-0 flex-1 rounded border border-blue-500 bg-white px-2 text-sm outline-none" />
      : editable ? <button type="button" title="Edit" onClick={() => setDraft(item.title)} className={text}>{item.title}</button> : <span className={text}>{item.title}</span>}
    {editable && <button type="button" aria-label={`Delete ${item.title}`} onClick={onRemove} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={14} /></button>}
  </li>
}
