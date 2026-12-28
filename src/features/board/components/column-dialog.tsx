import { useState, type FormEvent } from 'react'
import { FormDialog, FormDialogActions, FormField } from '../../../components/common/form-dialog'
import { ColorPicker } from '../../../components/common/color-picker'
import { COLOR_PALETTE } from '../../../lib/color-palette'
import { profileError } from '../../profile/profile.api'
import type { BoardColumn, BoardColumnPayload } from '../api/board.api'

/** Adds a column, or edits `column` when one is given. */
export function ColumnDialog({ column, onSave, onClose }: { column?: BoardColumn; onSave: (payload: BoardColumnPayload) => Promise<unknown>; onClose: () => void }) {
  const [name, setName] = useState(column?.name ?? '')
  const currentColor = (column?.color ?? COLOR_PALETTE[0][1]).toLowerCase()
  const [color, setColor] = useState(currentColor)
  const [limit, setLimit] = useState(column?.wipLimit?.toString() ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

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
      <ColorPicker value={color} onChange={setColor} current={currentColor} />
      <FormField label="Task limit (WIP)" type="number" min={1} max={10000} step={1} value={limit} onChange={(event) => setLimit(event.target.value)} hint="Leave empty for no limit." />
      <FormDialogActions busy={busy} error={error} label={column ? 'Save changes' : 'Add column'} onClose={onClose} />
    </form>
  </FormDialog>
}
