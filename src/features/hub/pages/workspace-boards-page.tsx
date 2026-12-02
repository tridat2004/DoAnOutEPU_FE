import { useMemo, useState } from 'react'
import { ArrowRight, Search, FolderKanban } from 'lucide-react'
import { BoardTile } from '../../projects/components/board-title'
import { useProjects } from '../../projects/hooks/use-projects'

export function WorkspaceBoardsPage() {
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState('recent')
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')

  const { data, isLoading, isError } = useProjects({
    page,
    limit: 12,
    keyword: keyword || undefined,
  })

  const projects = useMemo(() => [...(data?.data || [])].sort((a, b) => sort === 'name'
    ? a.name.localeCompare(b.name)
    : new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime()), [data, sort])
  const meta = data?.meta

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPage(1)
    setKeyword(keywordInput.trim())
  }

  return (
    <div className="mx-auto max-w-[1480px] space-y-4">

      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 self-start rounded-lg bg-teal-50 px-3 py-2.5 text-sm font-semibold text-teal-900"><FolderKanban size={17} /> All projects {meta && <span className="rounded-md bg-white px-2 py-1 text-xs text-slate-600">{meta.total}</span>}</div>
        <form onSubmit={handleSearchSubmit} className="flex min-w-0 flex-wrap gap-2">
          <div className="relative min-w-0 flex-1 sm:w-64"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input aria-label="Search projects" value={keywordInput} onChange={(e) => setKeywordInput(e.target.value)} placeholder="Search projects" className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-10 text-sm outline-none" /><button type="submit" aria-label="Submit project search" className="absolute right-1 top-1 rounded-md p-2 text-slate-500 hover:bg-slate-200"><ArrowRight size={16} /></button></div>
          <select aria-label="Sort projects on this page" value={sort} onChange={(e) => setSort(e.target.value)} className="filter-select h-10 max-w-full rounded-lg border border-slate-200 bg-white pl-3 text-sm"><option value="recent">Recently active</option><option value="name">Name</option></select>
        </form>
      </div>

      {isError && (
        <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-600">
          Failed to load projects.
        </div>
      )}

      {isLoading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-[250px] animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
            />
          ))}
        </div>
      )}

      {!isLoading && !isError && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <BoardTile key={project.id} project={project} />
          ))}
        </div>
      )}

      {!isLoading && !isError && projects.length === 0 && <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center"><h2 className="text-lg font-semibold">{keyword ? 'No matching projects' : 'Your next project starts here'}</h2><p className="mt-2 text-sm text-slate-500">{keyword ? 'Try a different name or clear your search.' : 'Create a project to bring your team and tasks together.'}</p></div>}

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-sm text-slate-500">
            Page <span className="font-semibold text-slate-900">{meta.page}</span> /{' '}
            <span className="font-semibold text-slate-900">{meta.totalPages}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              disabled={meta.page <= 1}
              onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50"
            >
              Previous
            </button>

            <button
              disabled={meta.page >= meta.totalPages}
              onClick={() => setPage((prev) => prev + 1)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

    </div>
  )
}
