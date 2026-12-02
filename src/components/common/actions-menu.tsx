import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, MoreHorizontal } from 'lucide-react'

type Action = {
  label: string
  onClick: () => void
  disabled?: boolean
  danger?: boolean
}

export function ActionsMenu({ label, actions, triggerText, align = 'right' }: { label: string; actions: Action[]; triggerText?: string; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    rootRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus()
    function dismiss(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [open])

  if (!actions.length) return null

  return (
    <div ref={rootRef} className="relative shrink-0" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }} onKeyDown={(event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setOpen(false)
        triggerRef.current?.focus()
      }
      if (open && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault()
        const items = Array.from(rootRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [])
        const index = items.indexOf(document.activeElement as HTMLButtonElement)
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
        items[next]?.focus()
      }
    }}>
      <button ref={triggerRef} type="button" title={label} aria-label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
        className={triggerText
          ? 'inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600'
          : 'grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-blue-600'}>
        {triggerText ? <>{triggerText}<ChevronDown size={14} aria-hidden="true" /></> : <MoreHorizontal size={18} />}
      </button>
      {open && (
        <div id={id} role="menu" aria-label={label} className={`absolute ${align === 'left' ? 'left-0' : 'right-0'} top-full z-40 mt-1 min-w-48 rounded-xl border border-slate-200 bg-white p-1 shadow-lg`}>
          {actions.map((action) => (
            <button key={action.label} type="button" role="menuitem" disabled={action.disabled}
              onClick={() => { setOpen(false); triggerRef.current?.focus(); action.onClick() }}
              className={`block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 focus:bg-slate-100 focus:outline-none disabled:opacity-40 ${action.danger ? 'text-red-600' : 'text-slate-700'}`}>
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
