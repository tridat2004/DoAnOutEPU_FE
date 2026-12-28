import type { Label } from './labels.api'

export function LabelChip({ label, small = false }: { label: Label; small?: boolean }) {
  return <span title={label.name} style={{ backgroundColor: `${label.color}26` }} className={`inline-flex min-w-0 max-w-full items-center gap-1.5 rounded font-medium text-slate-800 ${small ? 'px-1.5 py-0.5 text-[11px]' : 'px-2.5 py-1 text-sm'}`}>
    <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: label.color }} /><span className="truncate">{label.name}</span>
  </span>
}
