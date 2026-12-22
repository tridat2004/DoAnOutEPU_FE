import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isCancel } from 'axios'
import { AlertCircle, ArrowLeft, ClipboardPaste, FileText, Loader2, ShieldCheck, Sparkles, UploadCloud, X } from 'lucide-react'
import { LEVELS } from './skill-levels'
import { CV_MAX_BYTES, apiErrorCode, profileApi, profileError, type CvImportResult, type SkillChoice } from './profile.api'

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
  const [result, setResult] = useState<CvImportResult | null>(null)
  const [unticked, setUnticked] = useState<Set<string>>(new Set())
  const [levels, setLevels] = useState<Record<string, number>>({})
  const [applying, setApplying] = useState(false)
  const [applyError, setApplyError] = useState('')
  const client = useQueryClient()
  const catalog = useQuery({ queryKey: ['skill-catalog'], queryFn: profileApi.catalog, staleTime: 60000 })
  const [startedAt, setStartedAt] = useState(0)
  const [now, setNow] = useState(0)

  useEffect(() => { ref.current?.showModal(); return () => abort.current?.abort() }, [])

  const extract = useMutation({
    mutationFn: () => {
      abort.current = new AbortController()
      return profileApi.extractCv({ projectId, signal: abort.current.signal, ...(mode === 'file' ? { file } : { text }) })
    },
    onMutate: () => { const t = Date.now(); setStartedAt(t); setNow(t) },
    onSuccess: data => { setResult(data); setUnticked(new Set()); setLevels({}); setApplyError('') },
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
  const names = new Map((catalog.data ?? []).map(skill => [skill.id, skill]))
  const matched = (result?.skills ?? []).filter(s => !existingIds.has(s.skillId))
  const alreadyChosen = (result?.skills.length ?? 0) - matched.length
  const fresh = result?.newSkills ?? []
  const matchedKey = (skillId: string) => `m:${skillId}`
  const freshKey = (name: string) => `n:${name.toLowerCase()}`
  const room = Math.max(0, max - existing.length)
  const chosenMatched = matched.filter(s => !unticked.has(matchedKey(s.skillId)))
  const chosenFresh = fresh.filter(s => !unticked.has(freshKey(s.name)))
  const chosenCount = chosenMatched.length + chosenFresh.length
  const overLimit = chosenCount > room
  const everyKey = [...matched.map(s => matchedKey(s.skillId)), ...fresh.map(s => freshKey(s.name))]
  const toggle = (key: string) => setUnticked(prev => { const next = new Set(prev); if (next.has(key)) next.delete(key); else next.add(key); return next })
  const levelOf = (key: string, fallback: number) => levels[key] ?? fallback

  const apply = async () => {
    setApplying(true); setApplyError('')
    try {
      // Matched skills first, then new ones; the room limit trims from the end so catalog skills win.
      const picks = new Map<string, number>()
      for (const s of chosenMatched) picks.set(s.skillId, levelOf(matchedKey(s.skillId), s.level))
      const wanted = chosenFresh.slice(0, Math.max(0, room - chosenMatched.length))
      if (wanted.length) {
        const resolved = await profileApi.createPendingSkills(wanted.map(s => ({ name: s.name, category: s.category })))
        await client.invalidateQueries({ queryKey: ['skill-catalog'] })
        for (const item of wanted) {
          const found = resolved.find(r => r.requested === item.name)
          if (found && !existingIds.has(found.skillId) && !picks.has(found.skillId)) picks.set(found.skillId, levelOf(freshKey(item.name), item.level))
        }
      }
      const toAdd: SkillChoice[] = [...picks].slice(0, room).map(([skillId, level]) => ({ skillId, level }))
      onApply([...existing, ...toAdd]); onClose()
    } catch (error) {
      setApplyError(profileError(error, 'Unable to add the new skills. Try again, or untick them.'))
    } finally {
      setApplying(false)
    }
  }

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
          <p className="mt-1 text-xs text-slate-500">{result ? 'Step 2 of 2 · Review suggestions' : 'Step 1 of 2 · Provide a CV'}</p>
        </div>
        <button type="button" aria-label="Close import" disabled={pending} onClick={close} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40"><X size={16} /></button>
      </header>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
        {!result && <>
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

        {result && <>
          {matched.length + fresh.length === 0
            ? <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">{alreadyChosen > 0 ? 'Every skill found in this CV is already on the profile.' : 'No technical skills were found in this CV. Go back to try another CV, or add skills manually.'}</div>
            : <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-slate-800">Found {matched.length + fresh.length} skill{matched.length + fresh.length > 1 ? 's' : ''} · <span className="text-blue-700">{chosenCount} selected</span></p>
                  <div className="flex gap-3 text-xs font-medium text-blue-600">
                    <button type="button" onClick={() => setUnticked(new Set())} className="hover:underline">Select all</button>
                    <button type="button" onClick={() => setUnticked(new Set(everyKey))} className="hover:underline">Clear</button>
                  </div>
                </div>
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">These are unverified AI suggestions. Untick anything that is not accurate and adjust the levels.</p>
                {matched.length > 0 && <SuggestionGroup title="In the skill catalog" count={matched.length}>
                  {matched.map(s => {
                    const key = matchedKey(s.skillId); const skill = names.get(s.skillId)
                    return <SuggestionRow key={key} checked={!unticked.has(key)} onToggle={() => toggle(key)} name={skill?.name ?? 'Skill'} meta={skill?.category} level={levelOf(key, s.level)} onLevel={level => setLevels(prev => ({ ...prev, [key]: level }))} evidence={s.evidence} />
                  })}
                </SuggestionGroup>}
                {fresh.length > 0 && <SuggestionGroup title="Not in the catalog yet" count={fresh.length} hint="Ticked skills are added to the catalog and wait for an admin to review them. You can use them right away.">
                  {fresh.map(s => {
                    const key = freshKey(s.name)
                    return <SuggestionRow key={key} checked={!unticked.has(key)} onToggle={() => toggle(key)} name={s.name} meta={s.category} tag="New" level={levelOf(key, s.level)} onLevel={level => setLevels(prev => ({ ...prev, [key]: level }))} evidence={s.evidence} />
                  })}
                </SuggestionGroup>}
                {alreadyChosen > 0 && <p className="text-xs text-slate-500">{alreadyChosen} skill{alreadyChosen > 1 ? 's' : ''} already on the profile — current levels kept.</p>}
                {overLimit && <p className="text-xs text-amber-700">Only {room} more skill{room === 1 ? '' : 's'} can be added (limit {max}); the last ones are left out.</p>}
                {applyError && <p role="alert" className="text-xs text-red-600">{applyError}</p>}
              </>}
        </>}
      </div>

      <footer className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4">
        {result
          ? <button type="button" disabled={applying} onClick={() => { setResult(null); extract.reset() }} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40"><ArrowLeft size={15} />Back</button>
          : <button type="button" disabled={pending} onClick={close} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40">Cancel</button>}
        {result
          ? <button type="button" disabled={!chosenCount || !room || applying} onClick={() => void apply()} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{applying && <Loader2 size={15} className="animate-spin" />}{chosenCount ? `Add ${Math.min(chosenCount, room)} skill${Math.min(chosenCount, room) > 1 ? 's' : ''}` : 'Nothing selected'}</button>
          : <button type="button" disabled={!canExtract} onClick={() => extract.mutate()} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{pending ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}Extract skills</button>}
      </footer>
    </dialog>,
    document.body,
  )
}

function SuggestionGroup({ title, count, hint, children }: { title: string; count: number; hint?: string; children: ReactNode }) {
  return <section>
    <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title} <span className="font-normal normal-case text-slate-400">({count})</span></h3>
    {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
    <div className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200">{children}</div>
  </section>
}

function SuggestionRow({ checked, onToggle, name, meta, tag, level, onLevel, evidence }: { checked: boolean; onToggle: () => void; name: string; meta?: string; tag?: string; level: number; onLevel: (level: number) => void; evidence?: string }) {
  return <div className={`flex items-start gap-3 px-3 py-2.5 transition ${checked ? 'bg-white' : 'bg-slate-50 opacity-60'}`}>
    <input type="checkbox" checked={checked} onChange={onToggle} aria-label={`Add ${name}`} className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 accent-teal-700" />
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span className="break-words text-sm font-medium text-slate-800">{name}</span>
        {meta && <span className="text-[11px] text-slate-400">{meta}</span>}
        {tag && <span className="rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700">{tag}</span>}
      </div>
      {evidence && <p className="mt-0.5 text-xs leading-5 text-slate-500">“{evidence}”</p>}
    </div>
    <div className="flex shrink-0 flex-col items-end gap-0.5">
      <div className="flex gap-0.5" role="group" aria-label={`Level for ${name}`}>
        {[1, 2, 3, 4, 5].map(value => <button key={value} type="button" disabled={!checked} aria-label={`${name} level ${value}`} aria-pressed={value === level} onClick={() => onLevel(value)} className="flex h-7 w-5 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-blue-600"><span className={`h-1.5 w-full rounded-sm ${value <= level ? 'bg-blue-600' : 'bg-slate-200'}`} /></button>)}
      </div>
      <span className="text-[11px] text-slate-500">{LEVELS[level - 1]}</span>
    </div>
  </div>
}
