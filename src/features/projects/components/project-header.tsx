import { Archive, ArchiveRestore, DoorOpen, FolderKanban, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../auth/store/auth-store'
import {
  useArchiveProject,
  useDeleteProject,
  useLeaveProject,
} from '../hooks/use-projects'
import type { ProjectItem } from '../types/project.types'

type Props = {
  project: ProjectItem
}

export function ProjectHeader({ project }: Props) {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const archiveMutation = useArchiveProject(project.id)
  const deleteMutation = useDeleteProject()
  const leaveMutation = useLeaveProject()
  const canUpdate = project.myPermissions?.includes('project.update') ?? false
  const canDelete = project.myPermissions?.includes('project.delete') ?? false
  const canLeave = project.myRole?.code !== 'system_admin' && project.owner?.id !== user?.id

  async function handleArchive() {
    const shouldArchive = !project.archivedAt
    if (!window.confirm(`${shouldArchive ? 'Archive' : 'Unarchive'} ${project.name}?`)) return

    try {
      await archiveMutation.mutateAsync(shouldArchive)
    } catch {
      window.alert(`Unable to ${shouldArchive ? 'archive' : 'unarchive'} this project.`)
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete ${project.name}? A system admin can restore it later.`)) return

    try {
      await deleteMutation.mutateAsync(project.id)
      navigate('/hub/workspace-boards', { replace: true })
    } catch {
      window.alert('Unable to delete this project.')
    }
  }

  async function handleLeave() {
    if (!window.confirm(`Leave ${project.name}?`)) return

    try {
      await leaveMutation.mutateAsync(project.id)
      navigate('/hub/workspace-boards', { replace: true })
    } catch {
      window.alert('Unable to leave this project.')
    }
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-900 to-slate-700 text-white shadow-sm">
            <FolderKanban size={24} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-700">
                {project.projectKey}
              </span>

              <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                {project.status || 'ACTIVE'} project
              </span>
            </div>

            <h1 className="mt-3 truncate text-3xl font-semibold text-slate-900">
              {project.name}
            </h1>

            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-500">
              {project.description || 'No description for this project yet.'}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-500">
              <div>
                Owner:{' '}
                <span className="font-medium text-slate-700">
                  {project.owner?.fullName || 'Unknown'}
                </span>
              </div>

              {project.updatedAt && (
                <div>
                  Updated:{' '}
                  <span className="font-medium text-slate-700">
                    {new Date(project.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {canUpdate && (
            <button
              type="button"
              onClick={() => void handleArchive()}
              disabled={archiveMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {project.archivedAt ? <ArchiveRestore size={16} /> : <Archive size={16} />}
              {project.archivedAt ? 'Unarchive' : 'Archive'}
            </button>
          )}
          {canLeave && (
            <button
              type="button"
              onClick={() => void handleLeave()}
              disabled={leaveMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <DoorOpen size={16} />
              Leave
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => void handleDelete()}
              disabled={deleteMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 size={16} />
              Delete
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
