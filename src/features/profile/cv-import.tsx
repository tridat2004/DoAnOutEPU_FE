import { useEffect, useRef, useState, type DragEvent } from 'react'
import { createPortal } from 'react-dom'
import { useMutation } from '@tanstack/react-query'
import { isCancel } from 'axios'
import { AlertCircle, ArrowLeft, ClipboardPaste, FileText, Loader2, ShieldCheck, Sparkles, UploadCloud, X } from 'lucide-react'
import { SkillPicker } from './skill-picker'
import { CV_MAX_BYTES, apiErrorCode, profileApi, profileError, type SkillChoice } from './profile.api'

const TEXT_MIN = 20
const TEXT_MAX = 12000
const ACCEPTED = /\.(pdf|docx|txt)$/i

type Mode = 'file' | 'text'
type Props = {
  /** Skills already chosen. They keep their levels; only new suggestions are added. */
  existing: SkillChoice[]
  onApply: (merged: SkillChoice[]) => void
  onClose: () => void
  /** Set when a project manager imports skills for an invitee. */
  projectId?: string
  max?: number
  title?: string
}

/** Self-contained modal for importing skill suggestions from a CV (file or pasted text). */
export function CvImportDialog({ existing, onApply, onClose, projectId, max = 50, title = 'Import skills from CV' }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const abort = useRef<AbortController | null>(null)
  const [mode, setMode] = useState<Mode>('file')
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const [text, setText] = useState('')
  const [dragging, setDragging] = useState(false)
  const [suggested, setSuggested] = useState<SkillChoice[] | null>(null)
  const [startedAt, setStartedAt] = useState(0)
  const [now, setNow] = useState(0)

  useEffect(() => { ref.current?.showModal(); return () => abort.current?.abort() }, [])

  const extract = useMutation({
    mutationFn: () => {
      abort.current = new AbortController()
      return profileApi.extractCv({ projectId, signal: abort.current.signal, ...(mode === 'file' ? { file } : { text }) })
    },
    onMutate: () => { const t = Date.now(); setStartedAt(t); setNow(t) },
    onSuccess: data => setSuggested(data.skills),
  })
  const pending = extract.isPending
  const elapsed = Math.max(0, Math.round((now - startedAt) / 1000))
  const cancelled = extract.isError && isCancel(extract.error)

  useEffect(() => {
    if (!pending) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [pending])

  const close = () => { if (!pending) onClose() }
  const pickFile = (picked: File | undefined) => {
    extract.reset()
    if (!picked) return
    if (!ACCEPTED.test(picked.name)) { setFileError('Choose a PDF, DOCX or TXT file.'); return }
    if (picked.size > CV_MAX_BYTES) { setFileError('Choose a file up to 5 MB.'); return }
    setFileError(''); setFile(picked)
  }
  const onDrop = (e: DragEvent) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files?.[0]) }
  const canExtract = !pending && (mode === 'file' ? !!file : text.trim().length >= TEXT_MIN)

  const existingIds = new Set(existing.map(s => s.skillId))
  const newSkills = (suggested ?? []).filter(s => !existingIds.has(s.skillId))
  const room = Math.max(0, max - existing.length)
  const toAdd = newSkills.slice(0, room)
  const apply = () => { onApply([...existing, ...toAdd]); onClose() }

  const errorCode = apiErrorCode(extract.error)
  const suggestPaste = mode === 'file' && (errorCode === 'SKILL_IMPORT_UNREADABLE_CV' || errorCode === 'SKILL_IMPORT_TIMEOUT')
  const canRetry = errorCode === 'SKILL_IMPORT_BUSY' || errorCode === 'SKILL_IMPORT_TIMEOUT' || errorCode === 'SKILL_IMPORT_INVALID_RESULT' || !errorCode
  const tab = (value: Mode, label: string, Icon: typeof FileText) =>
    <button type="button" role="tab" aria-selected={mode === value} disabled={pending} onClick={() => { setMode(value); extract.reset() }}
      className={`flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${mode === value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
      <Icon size={15} />{label}
    </button>

  return createPortal(
    <dialog ref={ref} aria-labelledby="cv-import-title"
      onCancel={e => { e.stopPropagation(); e.preventDefault(); close() }}
      onClick={e => e.stopPropagation()}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl flex-col overflow-hidden rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-900/50 open:flex">
      <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
        <div>
          <h2 id="cv-import-title" className="flex items-center gap-2 text-base font-semibold text-slate-900"><Sparkles size={16} className="text-blue-600" />{title}</h2>
          <p className="mt-1 text-xs text-slate-500">{suggested ? 'Step 2 of 2 · Review suggestions' : 'Step 1 of 2 · Provide a CV'}</p>
        </div>
        <button type="button" aria-label="Close import" disabled={pending} onClick={close} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40"><X size={16} /></button>
      </header>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
        {!suggested && <>
          <div role="tablist" aria-label="CV source" className="flex gap-1 rounded-lg bg-slate-100 p-1">
            {tab('file', 'Upload file', FileText)}{tab('text', 'Paste text', ClipboardPaste)}
          </div>

          {mode === 'file' ? (file
            ? <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600"><FileText size={18} /></span>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-800">{file.name}</p><p className="text-xs text-slate-500">{file.size < 1024 ? `${file.size} B` : file.size < 1048576 ? `${Math.round(file.size / 1024)} KB` : `${(file.size / 1048576).toFixed(1)} MB`}</p></div>
                <button type="button" aria-label="Remove file" disabled={pending} onClick={() => { setFile(null); extract.reset() }} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"><X size={16} /></button>
              </div>
            : <label onDragOver={e => { e.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={onDrop}
                className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${dragging ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'}`}>
                <UploadCloud size={28} className="text-blue-600" />
                <span className="text-sm font-medium text-slate-800">Drop your CV here or <span className="text-blue-600 underline">browse</span></span>
                <span className="text-xs text-slate-500">PDF, DOCX or TXT · up to 5 MB · max 30 pages</span>
                <input type="file" accept=".pdf,.docx,.txt" className="sr-only" onChange={e => { pickFile(e.target.files?.[0]); e.target.value = '' }} />
              </label>)
            : <label className="block">
                <span className="sr-only">CV text</span>
                <textarea aria-label="CV text" value={text} maxLength={TEXT_MAX} rows={9} disabled={pending} onChange={e => { setText(e.target.value); extract.reset() }}
                  placeholder="Paste the experience and skills sections of the CV…"
                  className="w-full resize-y rounded-xl border border-slate-300 p-3 text-sm leading-6 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
                <span className="mt-1 flex justify-between text-[11px] text-slate-500">
                  <span>{text.trim().length < TEXT_MIN ? `At least ${TEXT_MIN} characters` : 'Looks good'}</span>
                  <span>{text.length.toLocaleString()} / {TEXT_MAX.toLocaleString()}</span>
                </span>
              </label>}

          {fileError && mode === 'file' && <p role="alert" className="text-xs text-red-600">{fileError}</p>}

          {pending && <div role="status" className="flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
            <Loader2 size={18} className="shrink-0 animate-spin text-blue-600" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-medium text-slate-800">{mode === 'file' && elapsed < 4 ? 'Reading document…' : 'AI is matching skills to the catalog…'}</p>
              <p className="text-xs text-slate-500">{elapsed}s · usually under a minute</p>
            </div>
            <button type="button" onClick={() => abort.current?.abort()} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
          </div>}

          {extract.isError && !cancelled && <div role="alert" className="flex gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1 space-y-2">
              <p>{profileError(extract.error, extract.error instanceof Error ? extract.error.message : 'Unable to import skills.')}</p>
              <div className="flex flex-wrap gap-2">
                {suggestPaste && <button type="button" onClick={() => { setMode('text'); extract.reset() }} className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-100">Paste text instead</button>}
                {canRetry && <button type="button" onClick={() => extract.mutate()} className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-100">Try again</button>}
                <button type="button" onClick={onClose} className="px-1 py-1.5 text-xs font-medium underline">Add skills manually</button>
              </div>
            </div>
          </div>}

          <p className="flex gap-2 text-[11px] leading-5 text-slate-500"><ShieldCheck size={14} className="mt-0.5 shrink-0 text-slate-400" />
            The CV text is sent to the configured AI provider and is not stored. Remove contact details you do not want to share.</p>
        </>}

        {suggested && <>
          {suggested.length === 0
            ? <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">No catalog skills were found in this CV. Go back to try another CV, or add skills manually.</div>
            : <>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-medium text-slate-800">Found {suggested.length} skill{suggested.length > 1 ? 's' : ''}</p>
                  {suggested.length !== newSkills.length && <p className="text-xs text-slate-500">{suggested.length - newSkills.length} already chosen — current levels kept</p>}
                </div>
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">These are unverified AI suggestions. Adjust levels or remove anything that is not accurate.</p>
                <SkillPicker value={suggested} onChange={setSuggested} max={30} showAdd={false} />
                {newSkills.length > room && <p className="text-xs text-amber-700">Only {room} more skill{room === 1 ? '' : 's'} can be added (limit {max}).</p>}
              </>}
        </>}
      </div>

      <footer className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4">
        {suggested
          ? <button type="button" onClick={() => { setSuggested(null); extract.reset() }} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"><ArrowLeft size={15} />Back</button>
          : <button type="button" disabled={pending} onClick={close} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40">Cancel</button>}
        {suggested
          ? <button type="button" disabled={!toAdd.length} onClick={apply} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{toAdd.length ? `Add ${toAdd.length} skill${toAdd.length > 1 ? 's' : ''}` : 'Nothing new to add'}</button>
          : <button type="button" disabled={!canExtract} onClick={() => extract.mutate()} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{pending ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}Extract skills</button>}
      </footer>
    </dialog>,
    document.body,
  )
}
