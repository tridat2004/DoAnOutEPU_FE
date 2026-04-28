import { useState } from 'react'
import { Link } from 'react-router-dom'
import { History } from 'lucide-react'
import { useActivities } from '../../activity/hooks/use-activity'

const actionOptions = [
  { label: 'All', value: '' },
  { label: 'Project created', value: 'project_created' },
  { label: 'Task created', value: 'task_created' },
  { label: 'Task updated', value: 'task_updated' },
  { label: 'Task status changed', value: 'task_status_changed' },
  { label: 'Task assignee changed', value: 'task_assignee_changed' },
  { label: 'Task commented', value: 'task_commented' },
  { label: 'Project member added', value: 'project_member_added' },
  { label: 'Project member removed', value: 'project_member_removed' },
]

export function ActivityPage() {
  const [page, setPage] = useState(1)
  const [actionType, setActionType] = useState('')

  const { data, isLoading, isError } = useActivities({
    page,
    limit: 12,
    actionType: actionType || undefined,
  })

  const items = data?.data || []
  const meta = data?.meta

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <section className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="flex items-center gap-3">
          <History size={28} className="text-slate-700" />
          <h1 className="text-5xl font-semibold tracking-tight text-slate-900">
            Activity
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={actionType}
            onChange={(e) => {
              setPage(1)
              setActionType(e.target.value)
            }}
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none"
          >
            {actionOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
            />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-600">
          Failed to load activity.
        </div>
      )}

      {!isLoading && !isError && items.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          No activity yet.
        </div>
      )}

      {!isLoading && !isError && items.length > 0 && (
        <div className="space-y-4">
          {items.map((item) => {
            const targetUrl = buildActivityTargetUrl(item)

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700">
                    {(item.actor?.fullName || 'U').charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-base leading-7 text-slate-700">
                      <span className="font-semibold text-slate-900">
                        {item.actor?.fullName || 'Unknown user'}
                      </span>{' '}
                      {item.message}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                      <span>{formatDateTime(item.createdAt)}</span>

                      {item.project && (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                          {item.project.projectKey}
                        </span>
                      )}

                      {targetUrl && (
                        <Link
                          to={targetUrl}
                          className="text-sm font-medium text-blue-700 hover:underline"
                        >
                          View details
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-sm text-slate-500">
            Page <span className="font-semibold text-slate-900">{meta.page}</span> /{' '}
            <span className="font-semibold text-slate-900">{meta.totalPages}</span>
            {' | '}
            Total <span className="font-semibold text-slate-900">{meta.total}</span>{' '}
            activities
          </div>

          <div className="flex items-center gap-3">
            <button
              disabled={!meta.hasPreviousPage}
              onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50"
            >
              Previous
            </button>

            <button
              disabled={!meta.hasNextPage}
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

function buildActivityTargetUrl(item: {
  targetType?: string | null
  metadata?: Record<string, unknown> | null
  project?: { id: string } | null
}) {
  const metadata = item.metadata || {}

  if (item.targetType === 'task' && item.project?.id) {
    const taskId = metadata.taskId as string | undefined
    if (taskId) return `/projects/${item.project.id}/tasks/${taskId}`
  }

  if (item.targetType === 'project' && item.project?.id) {
    return `/projects/${item.project.id}/summary`
  }

  if (item.project?.id) {
    return `/projects/${item.project.id}/summary`
  }

  return null
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString()
}
