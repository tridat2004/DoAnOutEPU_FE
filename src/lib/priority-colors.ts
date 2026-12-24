const COLORS: Record<string, string> = {
  urgent: 'bg-red-100 text-red-800',
  high: 'bg-orange-100 text-orange-800',
  medium: 'bg-amber-100 text-amber-800',
}

export const priorityColor = (code?: string) => COLORS[code ?? ''] ?? 'bg-slate-100 text-slate-600'
