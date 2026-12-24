import { useState, type FormEvent } from 'react'
import { FormDialog, FormDialogActions, FormField } from '../../../components/common/form-dialog'
import { profileError } from '../../profile/profile.api'
import type { BoardColumn, BoardColumnPayload } from '../api/board.api'

const COLORS = [
  ['Gray', '#64748b'], ['Blue', '#3b82f6'], ['Purple', '#8b5cf6'], ['Pink', '#ec4899'],
  ['Red', '#ef4444'], ['Orange', '#f59e0b'], ['Green', '#22c55e'], ['Teal', '#14b8a6'],
]

/** Adds a column, or edits `column` when one is given. */
export function ColumnDialog({ column, onSave, onClose }: { column?: BoardColumn; onSave: (payload: BoardColumnPayload) => Promise<unknown>; onClose: () => void }) {
  const [name, setName] = useState(column?.name ?? '')
  const [color, setColor] = useState((column?.color ?? COLORS[0][1]).toLowerCase())
  const [limit, setLimit] = useState(column?.wipLimit?.toString() ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // A colour chosen before this list existed stays available.
  const colors = COLORS.some(([, value]) => value === color) ? COLORS : [...COLORS, ['Current', color]]

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onSave({ name: name.trim(), color, wipLimit: limit ? Number(limit) : column ? null : undefined })
      onClose()
    } catch (failure) {
      setError(profileError(failure, 'Unable to save the column.'))
      setBusy(false)
    }
  }

  return <FormDialog title={column ? 'Edit column' : 'Add column'} busy={busy} onClose={onClose}>
    <form onSubmit={(event) => void submit(event)} className="space-y-4">
      <FormField label="Name" autoFocus required pattern=".*\S.*" maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />
      <fieldset>
        <legend className="text-sm font-medium text-slate-700">Color</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {colors.map(([label, value]) => <label key={value} title={label} className="cursor-pointer">
            <input type="radio" name="column-color" aria-label={label} checked={color === value} onChange={() => setColor(value)} className="peer sr-only" />
            <span className="block h-8 w-8 rounded-full ring-offset-2 peer-checked:ring-2 peer-checked:ring-slate-900 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-600" style={{ backgroundColor: value }} />
          </label>)}
        </div>
      </fieldset>
      <FormField label="Task limit (WIP)" type="number" min={1} max={10000} step={1} value={limit} onChange={(event) => setLimit(event.target.value)} hint="Leave empty for no limit." />
      <FormDialogActions busy={busy} error={error} label={column ? 'Save changes' : 'Add column'} onClose={onClose} />
    </form>
  </FormDialog>
}
