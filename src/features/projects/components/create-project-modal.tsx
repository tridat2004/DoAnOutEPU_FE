import { useEffect, useId, useRef, useState } from 'react'
import { Sparkles, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useCreateProject } from '../hooks/use-projects'
import { generateProjectKey } from '../utils/generate-project-key'
import { AiProjectForm } from '../../ai/components/ai-project-form'
import { boardColors, saveBoardColor } from '../utils/board-color'

type CreateBoardModalProps = { open: boolean; onClose: () => void }

export function CreateBoardModal({ open, onClose }: CreateBoardModalProps) {
  const navigate = useNavigate()
  const id = useId()
  const createProjectMutation = useCreateProject()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [mode, setMode] = useState<'board' | 'ai'>('board')
  const [aiBusy, setAiBusy] = useState(false)
  const [title, setTitle] = useState('')
  const [color, setColor] = useState(boardColors[0])
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) dialogRef.current?.showModal()
    else dialogRef.current?.close()
  }, [open])

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault()
    if (!title.trim() || createProjectMutation.isPending) return
    setError('')
    try {
      const result = await createProjectMutation.mutateAsync({
        name: title.trim(), projectKey: generateProjectKey(title),
      })
      saveBoardColor(result.data.id, color)
      setTitle('')
      setColor(boardColors[0])
      onClose()
      navigate(`/projects/${result.data.id}/board`)
    } catch {
      setError('Unable to create the board. Please try again.')
    }
  }

  return (
    <dialog ref={dialogRef} aria-labelledby={`${id}-heading`} onCancel={(event) => { if (aiBusy) event.preventDefault(); else onClose() }}
      className={`fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl backdrop:bg-slate-700/60 ${mode === 'ai' ? 'max-w-5xl' : 'max-w-sm'}`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 id={`${id}-heading`} className="text-lg font-semibold">{mode === 'ai' ? 'Create a project' : 'Create board'}</h2>
          <button type="button" onClick={onClose} disabled={aiBusy} aria-label="Close create board" className="rounded-lg bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"><X size={18} /></button>
        </div>
        <div className="mb-5 flex gap-2 border-b border-slate-200 pb-3">
          <button type="button" disabled={aiBusy} onClick={() => setMode('board')} className={`rounded-lg px-3 py-2 text-sm font-medium ${mode === 'board' ? 'bg-blue-50 text-blue-700' : 'text-slate-500'}`}>Simple board</button>
          <button type="button" disabled={aiBusy} onClick={() => setMode('ai')} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${mode === 'ai' ? 'bg-teal-50 text-teal-700' : 'text-slate-500'}`}><Sparkles size={15} />Create with AI</button>
        </div>
        {mode === 'ai' ? <AiProjectForm onClose={onClose} onBusyChange={setAiBusy} /> : <form onSubmit={(event) => void handleCreate(event)}>
        <div className="mb-4 flex h-24 items-end rounded-xl p-3 text-sm font-semibold text-white" style={{ backgroundColor: color }}>
          <span className="truncate">{title.trim() || 'Your new board'}</span>
        </div>
        <label htmlFor={`${id}-title`} className="mb-1 block text-sm font-medium text-slate-600">Board title</label>
        <input id={`${id}-title`} autoFocus required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Enter board title"
          className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-600">Color</legend>
          <div className="flex gap-2">
            {boardColors.map((value, index) => (
              <label key={value} className="relative cursor-pointer">
                <input type="radio" name={`${id}-color`} value={value} checked={color === value} onChange={() => setColor(value)} className="peer sr-only" aria-label={['Purple', 'Green', 'Blue', 'Orange', 'Pink', 'Slate'][index]} />
                <span className="block h-8 w-8 rounded-full ring-offset-2 peer-checked:ring-2 peer-checked:ring-slate-700 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-blue-600" style={{ backgroundColor: value }} />
              </label>
            ))}
          </div>
        </fieldset>
        {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50">Cancel</button>
          <button type="submit" disabled={!title.trim() || createProjectMutation.isPending} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
            {createProjectMutation.isPending ? 'Creating...' : 'Create'}
          </button>
        </div>
      </form>}
    </dialog>
  )
}

export { CreateBoardModal as CreateProjectModal }
