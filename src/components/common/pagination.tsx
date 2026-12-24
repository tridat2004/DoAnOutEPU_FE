/** Total plus Previous/Next for a list the API pages. The buttons appear once there is more than one page. */
export function Pagination({ label, noun, page, total, totalPages, busy, onPage }: {
  label: string
  /** Singular; an "s" is added for other counts. */
  noun: string
  page: number
  total: number
  totalPages: number
  busy: boolean
  onPage: (page: number) => void
}) {
  const button = 'rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium hover:bg-slate-50 disabled:opacity-40'

  return (
    <nav aria-label={label} className="flex items-center justify-between gap-3 text-sm text-slate-600">
      <span>{total} {total === 1 ? noun : `${noun}s`}</span>
      {(totalPages > 1 || page > 1) && (
        <span className="flex items-center gap-3">
          Page {page} of {totalPages}
          <button type="button" disabled={busy || page <= 1} onClick={() => onPage(page - 1)} className={button}>Previous</button>
          <button type="button" disabled={busy || page >= totalPages} onClick={() => onPage(page + 1)} className={button}>Next</button>
        </span>
      )}
    </nav>
  )
}
