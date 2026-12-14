import { Archive } from 'lucide-react'
import { ActionsMenu } from '../../../components/common/actions-menu'
import { getBoardColor } from '../utils/board-color'
import { useLocation, useNavigate } from 'react-router-dom'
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
  const showDetails = useLocation().pathname.endsWith('/summary')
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
    <div>
    <header className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <div aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-bold text-white shadow-sm ring-1 ring-black/5" style={{ backgroundColor: getBoardColor(project.id) }}>{project.projectKey?.slice(0, 2) || project.name[0]?.toUpperCase()}</div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-2xl font-semibold tracking-tight text-slate-900">{project.name}</h1>
            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{project.projectKey}</span>
            {(showDetails || project.archivedAt) && <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium capitalize text-emerald-700">{project.archivedAt ? 'Archived' : (project.status || 'ACTIVE').toLowerCase().replace('_', ' ')}</span>}
          </div>
          {showDetails && <p className="mt-1 text-sm text-slate-500">{project.description && `${project.description} | `}Owner: {project.owner?.fullName || 'Unknown'}</p>}
        </div>
      </div>
      <ActionsMenu label="Project actions" actions={[
        ...(canUpdate ? [{ label: project.archivedAt ? 'Unarchive project' : 'Archive project', disabled: archiveMutation.isPending, onClick: () => void handleArchive() }] : []),
        ...(canLeave ? [{ label: 'Leave project', disabled: leaveMutation.isPending, onClick: () => void handleLeave() }] : []),
        ...(canDelete ? [{ label: 'Delete project', danger: true, disabled: deleteMutation.isPending, onClick: () => void handleDelete() }] : []),
      ]} />
    </header>
    {project.archivedAt && <p role="status" className="mt-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
      <Archive size={15} className="shrink-0" />
      {user?.systemRole === 'ADMIN'
        ? 'This project is archived. Members can only view it; as an admin you can still make changes or unarchive it.'
        : 'This project is archived and read-only. Only an admin can make changes or unarchive it.'}
    </p>}
    </div>
  )
}
