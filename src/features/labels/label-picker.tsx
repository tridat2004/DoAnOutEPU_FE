import { useState, type FormEvent } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { ColorPicker } from '../../components/common/color-picker'
import { FormField } from '../../components/common/form-dialog'
import { COLOR_PALETTE } from '../../lib/color-palette'
import { profileError } from '../profile/profile.api'
import { LabelChip } from './label-chip'
import { useDeleteLabel, useLabels, useSaveLabel, useSetTaskLabels, useTaskLabels, type Label } from './labels.api'

/** Ticks labels on a task. People who manage the board can also create, change and delete the project's labels here. */
export function LabelPicker({ projectId, taskId, canManage }: { projectId: string; taskId: string; canManage: boolean }) {
  const labels = useLabels(projectId)
  const current = useTaskLabels(projectId, taskId)
  const setLabels = useSetTaskLabels(projectId, taskId)
  const deleteLabel = useDeleteLabel(projectId)
  const [editing, setEditing] = useState<Label | 'new' | null>(null)

  if (editing) return <LabelForm projectId={projectId} label={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />
  if (labels.isError || current.isError) return <p role="alert" className="text-sm text-red-700">Unable to load labels. <button type="button" onClick={() => { void labels.refetch(); void current.refetch() }} className="underline">Retry</button></p>
  if (!labels.data || !current.data) return <p role="status" className="text-sm text-slate-500">Loading...</p>

  const selected = current.data
  const toggle = (label: Label) => setLabels.mutate(selected.some((item) => item.id === label.id) ? selected.filter((item) => item.id !== label.id) : [...selected, label])
  const error = setLabels.error || deleteLabel.error
  return <div className="space-y-3">
    {labels.data.length === 0 && <p className="text-sm text-slate-500">{canManage ? 'This project has no labels yet.' : 'This project has no labels yet. A manager can add them.'}</p>}
    <ul className="max-h-60 space-y-1 overflow-y-auto">{labels.data.map((label) => <li key={label.id} className="flex items-center gap-1">
      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-50">
        <input type="checkbox" checked={selected.some((item) => item.id === label.id)} onChange={() => toggle(label)} className="h-4 w-4 shrink-0" /><LabelChip label={label} />
      </label>
      {canManage && <>
        <button type="button" aria-label={`Edit label ${label.name}`} onClick={() => setEditing(label)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><Pencil size={14} /></button>
        <button type="button" aria-label={`Delete label ${label.name}`} disabled={deleteLabel.isPending} onClick={() => { if (window.confirm(`Delete the label "${label.name}"? It is removed from every task.`)) deleteLabel.mutate(label.id) }} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={14} /></button>
      </>}
    </li>)}</ul>
    {error && <p role="alert" className="text-sm text-red-700">{profileError(error)}</p>}
    {canManage && <button type="button" onClick={() => setEditing('new')} className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"><Plus size={15} />New label</button>}
  </div>
}

function LabelForm({ projectId, label, onDone }: { projectId: string; label?: Label; onDone: () => void }) {
  const save = useSaveLabel(projectId)
  const [name, setName] = useState(label?.name ?? '')
  const [color, setColor] = useState(label?.color ?? COLOR_PALETTE[0][1])
  function submit(event: FormEvent) {
    event.preventDefault()
    save.mutate({ id: label?.id, name: name.trim(), color }, { onSuccess: onDone })
  }
  return <form onSubmit={submit} className="space-y-4">
    <FormField label="Label name" autoFocus required pattern=".*\S.*" maxLength={40} value={name} onChange={(event) => setName(event.target.value)} />
    <ColorPicker small value={color} onChange={setColor} current={label?.color ?? color} />
    {save.error && <p role="alert" className="text-sm text-red-700">{profileError(save.error)}</p>}
    <div className="flex justify-end gap-2">
      <button type="button" disabled={save.isPending} onClick={onDone} className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200">Back</button>
      <button disabled={save.isPending} className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">{label ? 'Save label' : 'Create label'}</button>
    </div>
  </form>
}

export function TaskLabels({ projectId, taskId }: { projectId: string; taskId: string }) {
  const { data } = useTaskLabels(projectId, taskId)
  if (!data?.length) return null
  return <section aria-label="Labels" className="mb-8"><h3 className="mb-3 text-sm font-semibold text-slate-700">Labels</h3><div className="flex flex-wrap gap-2">{data.map((label) => <LabelChip key={label.id} label={label} />)}</div></section>
}
