import { useEffect, useState } from 'react'
import { CheckCircle2, X } from 'lucide-react'
import { dismissToast, useToastStore } from '../../lib/toast'

const VISIBLE_MS = 3500

export function Toaster() {
  const toast = useToastStore(s => s.toast)
  // The live region stays mounted so screen readers announce what appears in it.
  return <div aria-live="polite" className="pointer-events-none fixed right-5 top-20 z-[200] max-w-[calc(100vw-2.5rem)]">
    {toast && <Toast key={toast.id} message={toast.message} />}
  </div>
}

function Toast({ message }: { message: string }) {
  const [held, setHeld] = useState(false)

  useEffect(() => {
    if (held) return
    const timer = setTimeout(dismissToast, VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [held])

  return <div onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} className="toast-in pointer-events-auto flex items-center gap-3 rounded-xl border border-slate-200 bg-white py-3 pl-4 pr-3 text-sm font-medium text-slate-800 shadow-lg">
    <CheckCircle2 size={18} aria-hidden="true" className="shrink-0 text-emerald-600" />
    <span className="min-w-0 break-words">{message}</span>
    <button type="button" aria-label="Dismiss message" onClick={dismissToast} className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={14} /></button>
  </div>
}
