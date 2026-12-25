import { useEffect, useId, useRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import { Loader2, X } from 'lucide-react'

export function FormDialog({ title, busy, wide = false, onClose, children }: { title: string; busy: boolean; wide?: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} aria-labelledby={titleId} onCancel={e => { e.preventDefault(); if (!busy) onClose() }} className={`fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] ${wide ? 'max-w-2xl' : 'max-w-md'} overflow-y-auto rounded-2xl bg-white p-6 shadow-xl backdrop:bg-slate-950/40`}>
    <header className="mb-5 flex items-start justify-between gap-3">
      <h2 id={titleId} className="min-w-0 break-words text-lg font-semibold text-slate-900">{title}</h2>
      <button type="button" disabled={busy} onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-40"><X size={18} /></button>
    </header>
    {children}
  </dialog>
}

export function FormField({ label, error, hint, ...input }: { label: string; error?: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const noteId = useId()
  const note = error || hint
  return <div>
    <label className="block text-sm font-medium text-slate-700">{label}
      <input {...input} aria-invalid={!!error} aria-describedby={note ? noteId : undefined} className={`mt-1 h-10 w-full rounded-lg border px-3 text-sm font-normal outline-none focus:border-teal-600 ${error ? 'border-red-400' : 'border-slate-300'}`} />
    </label>
    {note && <p id={noteId} className={`mt-1 text-xs ${error ? 'text-red-700' : 'text-slate-500'}`}>{note}</p>}
  </div>
}

export function FormSelect({ label, error, children, ...select }: { label: string; error?: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return <div>
    <label htmlFor={id} className="block text-sm font-medium text-slate-700">{label}</label>
    <select {...select} id={id} aria-invalid={!!error} className={`mt-1 h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-600 ${error ? 'border-red-400' : 'border-slate-300'}`}>{children}</select>
    {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
  </div>
}

export function FormDialogActions({ busy, error, label, danger = false, onClose }: { busy: boolean; error?: string; label: string; danger?: boolean; onClose: () => void }) {
  return <>
    {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    <div className="flex justify-end gap-2 pt-1">
      <button type="button" disabled={busy} onClick={onClose} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
      <button type="submit" disabled={busy} className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white disabled:opacity-60 ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-teal-700 hover:bg-teal-800'}`}>{busy && <Loader2 size={15} className="animate-spin" />}{label}</button>
    </div>
  </>
}
