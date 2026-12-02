import { NavLink, useParams } from 'react-router-dom'
import {
  AlignJustify,
  BarChart3,
  CalendarRange,
  KanbanSquare,
  Trash2,
  Users,
} from 'lucide-react'
import { useProjectDetail } from '../hooks/use-projects'

const tabs = [
  {
    label: 'Summary',
    path: 'summary',
    icon: BarChart3,
  },
  {
    label: 'List',
    path: 'list',
    icon: AlignJustify,
  },
  {
    label: 'Board',
    path: 'board',
    icon: KanbanSquare,
  },
  {
    label: 'Timeline',
    path: 'timeline',
    icon: CalendarRange,
  },
  {
    label: 'Members',
    path: 'members',
    icon: Users,
  },
]

export function ProjectTabs() {
  const { projectId = '' } = useParams()
  const { data } = useProjectDetail(projectId)
  const visibleTabs = data?.data.myPermissions?.includes('task.delete')
    ? [...tabs, { label: 'Trash', path: 'trash', icon: Trash2 }]
    : tabs

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-1">
      <div className="flex flex-wrap gap-1">
        {visibleTabs.map((tab) => {

          return (
            <NavLink
              key={tab.path}
              to={`/projects/${projectId}/${tab.path}`}
              className={({ isActive }) =>
                `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:text-slate-900'
                }`
              }
            >
              <tab.icon size={16} aria-hidden="true" />
              <span>{tab.label}</span>
            </NavLink>
          )
        })}
      </div>
    </section>
  )
}
