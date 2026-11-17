import { useMemo, useState } from 'react'
import { Loader2, RotateCcw, Search, Trash2 } from 'lucide-react'
import { useAuthStore } from '../../auth/store/auth-store'
import { useDeletedProjects, useRestoreProject } from '../hooks/use-projects'

export function ProjectTrashPage() {
  const user = useAuthStore((state) => state.user)
  const [page, setPage] = useState(1)
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const isAdmin = user?.systemRole === 'ADMIN'
  const { data, isLoading, isError } = useDeletedProjects(
    { page, limit: 10, keyword: keyword || undefined },
    isAdmin,
  )
  const restoreMutation = useRestoreProject()
  const projects = useMemo(() => data?.data ?? [], [data])
  const meta = data?.meta

  if (!isAdmin) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-800">
        Only system administrators can access project trash.
      </div>
    )
  }

  function handleSearch(event: React.FormEvent) {
    event.preventDefault()
    setPage(1)
    setKeyword(keywordInput.trim())
  }

  async function handleRestore(projectId: string, name: string) {
    if (!window.confirm(`Restore ${name}?`)) return

    try {
      await restoreMutation.mutateAsync(projectId)
    } catch {
      window.alert('Unable to restore this project.')
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
            <Trash2 size={16} />
            Administration
          </div>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">Project trash</h1>
          <p className="mt-1 text-sm text-slate-500">Review and restore deleted projects.</p>
        </div>

        <form onSubmit={handleSearch} className="flex w-full gap-2 sm:max-w-md">
          <input
            value={keywordInput}
            onChange={(event) => setKeywordInput(event.target.value)}
            placeholder="Search name or project key"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          />
          <button
            type="submit"
            title="Search"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white"
          >
            <Search size={17} />
          </button>
        </form>
      </header>

      {isLoading && (
        <div className="flex items-center justify-center py-16 text-slate-500">
          <Loader2 className="mr-2 animate-spin" size={18} />
          Loading deleted projects...
        </div>
      )}

      {!isLoading && isError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Unable to load deleted projects.
        </div>
      )}

      {!isLoading && !isError && projects.length === 0 && (
        <div className="border border-dashed border-slate-300 py-14 text-center">
          <Trash2 className="mx-auto text-slate-400" size={26} />
          <p className="mt-3 font-medium text-slate-800">Project trash is empty</p>
        </div>
      )}

      {!isLoading && !isError && projects.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          {projects.map((project) => (
            <div
              key={project.id}
              className="grid gap-3 border-b border-slate-100 px-4 py-4 last:border-0 md:grid-cols-[minmax(0,1fr)_220px_120px] md:items-center md:gap-4"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-500">{project.projectKey}</p>
                <p className="mt-1 truncate font-medium text-slate-900">{project.name}</p>
              </div>
              <div className="text-sm text-slate-600">
                <p>{new Date(project.deletedAt).toLocaleString()}</p>
                <p className="mt-1 text-xs text-slate-500">
                  by {project.deletedBy?.fullName ?? 'Unknown user'}
                </p>
              </div>
              <div className="md:text-right">
                <button
                  type="button"
                  onClick={() => void handleRestore(project.id, project.name)}
                  disabled={restoreMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RotateCcw size={15} />
                  Restore
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <footer className="flex items-center justify-between border-t border-slate-200 pt-4 text-sm">
          <span className="text-slate-500">Page {meta.page} of {meta.totalPages}</span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={meta.page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-lg border border-slate-300 px-3 py-2 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={meta.page >= meta.totalPages}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-slate-300 px-3 py-2 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </footer>
      )}
    </div>
  )
}
