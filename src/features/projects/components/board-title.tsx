import { ArrowUpRight, FolderKanban, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ProjectItem } from '../types/project.types'

type Props = { project: ProjectItem; variant?: 'primary' | 'secondary' }

export function BoardTile({ project }: Props) {
  const status = project.archivedAt ? 'Archived' : (project.status || 'ACTIVE').toLowerCase().replace('_', ' ')
  return (
    <Link to={`/projects/${project.id}/board`} className="group flex h-full min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-300 hover:shadow-md focus-visible:ring-2 focus-visible:ring-teal-600">
      <div className="mb-3 flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><FolderKanban size={23} /></span>
        <div className="min-w-0 flex-1"><p className="mb-1 text-xs font-semibold tracking-wider text-slate-500">{project.projectKey}</p><h3 className="line-clamp-2 text-lg font-semibold leading-6 tracking-tight text-slate-900">{project.name}</h3></div>
        <ArrowUpRight size={18} className="shrink-0 text-slate-400 group-hover:text-teal-700" />
      </div>
      <span className={`mb-3 self-start rounded-full px-2.5 py-1 text-xs font-medium capitalize ${status === 'active' ? 'bg-teal-50 text-teal-800' : 'bg-slate-100 text-slate-600'}`}>{status}</span>
      <p className="mb-4 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">{project.description || 'Plan tasks, coordinate your team and track delivery.'}</p>
      <Progress value={project.taskProgress} />
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="flex min-w-0 items-center gap-2 text-sm text-slate-600"><UserRound size={16} className="shrink-0" /><span className="truncate">{project.owner?.fullName || 'Project workspace'}</span></span>
        <span className="shrink-0 text-xs font-semibold text-teal-700">Open project</span>
      </div>
    </Link>
  )
}

function Progress({ value }: { value: ProjectItem['taskProgress'] }) {
  const { total, done, overdue } = value ?? { total: 0, done: 0, overdue: 0 }
  const percent = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="mb-4">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-slate-600">
        <span>{total ? <><strong className="font-semibold text-slate-900">{done}/{total}</strong> tasks done</> : 'No tasks yet'}{overdue > 0 && <span className="ml-2 font-medium text-red-700">{overdue} overdue</span>}</span>
        {total > 0 && <span className="font-semibold text-slate-900">{percent}%</span>}
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-teal-600" style={{ width: `${percent}%` }} /></div>
    </div>
  )
}
