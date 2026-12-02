import { CapacitySummary } from '../../capacity/capacity-panel'
import { useParams } from 'react-router-dom'
import {
  useAiProjectRiskSummary,
  useAiProjectSummary,
  useProjectDashboard,
} from '../hooks/use-dashboard'

export function ProjectSummaryPage() {
  const { projectId = '' } = useParams()

  const { data: dashboardData, isLoading, isError } = useProjectDashboard(projectId)
  const { data: aiSummaryData, refetch: generateSummary, isFetching: generatingSummary, isError: summaryError } = useAiProjectSummary(projectId, false)
  const { data: aiRiskData, refetch: generateRisk, isFetching: generatingRisk, isError: riskError } = useAiProjectRiskSummary(projectId, false)

  const dashboard = dashboardData?.data
  const aiSummary = aiSummaryData?.data
  const aiRisk = aiRiskData?.data

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-36 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="h-80 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-80 animate-pulse rounded-xl bg-slate-100" />
        </div>
      </div>
    )
  }

  if (isError || !dashboard) {
    return (
      <div className="rounded-xl bg-red-50 p-6 text-red-600 shadow-sm">
        Unable to load the project dashboard.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total tasks"
          value={String(dashboard.taskSummary.totalTasks)}
        />
        <StatCard
          title="In progress"
          value={String(
            dashboard.taskSummary.byStatus.find((item) => item.code === 'in_progress')
              ?.count || 0,
          )}
        />
        <StatCard
          title="Done"
          value={String(
            dashboard.taskSummary.byStatus.find((item) => item.code === 'done')?.count || 0,
          )}
        />
        <StatCard
          title="Overdue"
          danger
          value={String(dashboard.dueSummary.overdueTasks)}
        />
      </section>

      <CapacitySummary projectId={projectId} />
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="contents">
          <div className="order-1 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">AI project summary</h2>
              <button onClick={() => void generateSummary()} disabled={generatingSummary} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-50">{generatingSummary ? 'Generating...' : 'Generate'}</button>
            </div>
            {summaryError && <p role="alert" className="mt-3 text-sm text-red-600">Unable to generate the summary. Please try again.</p>}

            {aiSummary ? (
              <div className="mt-4 space-y-4">
                <BadgeTone value={aiSummary.projectHealth} />

                <p className="text-sm leading-7 text-slate-600">
                  {aiSummary.overallSummary}
                </p>

                <div>
                  <h3 className="text-base font-semibold text-slate-900">Top risks</h3>
                  <ul className="mt-3 space-y-2">
                    {aiSummary.topRisks.map((risk, index) => (
                      <li
                        key={index}
                        className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700"
                      >
                        {risk}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Recommended actions
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {aiSummary.recommendedActions.map((action, index) => (
                      <li
                        key={index}
                        className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
                      >
                        {action}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">No summary yet. Generate one to see progress and next steps.</p>
            )}
          </div>

          <div className="order-3 rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-base font-semibold text-slate-900">Workload</h2>

            <div className="mt-5 space-y-3">
              {dashboard.workloadSummary.map((item) => (
                <div
                  key={item.memberId}
                  className="py-1"
                >
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <p className="font-medium text-slate-900">{item.user.fullName}</p>
                    <p className="text-slate-500">{item.workload.openTasks} open</p>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.min(100, item.workload.openTasks / Math.max(1, dashboard.taskSummary.totalTasks) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="contents">
          <div className="order-2 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">AI risk summary</h2>
              <button onClick={() => void generateRisk()} disabled={generatingRisk} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-50">{generatingRisk ? 'Generating...' : 'Generate'}</button>
            </div>
            {riskError && <p role="alert" className="mt-3 text-sm text-red-600">Unable to generate the risk summary. Please try again.</p>}

            {aiRisk ? (
              <div className="mt-4 space-y-4">
                <BadgeTone value={aiRisk.projectRiskLevel} />

                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Tasks needing attention
                  </h3>
                  <div className="mt-3 space-y-3">
                    {aiRisk.tasksNeedingAttention.map((item, index) => (
                      <div
                        key={`${item.taskCode}-${index}`}
                        className="rounded-2xl bg-amber-50 p-4"
                      >
                        <p className="text-sm font-semibold text-slate-900">
                          {item.taskCode} | {item.title}
                        </p>
                        <p className="mt-2 text-sm text-slate-600">{item.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Overloaded members
                  </h3>
                  <div className="mt-3 space-y-2">
                    {aiRisk.overloadedMembers.map((member, index) => (
                      <div
                        key={`${member.fullName}-${index}`}
                        className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3"
                      >
                        <span className="text-sm font-medium text-slate-900">
                          {member.fullName}
                        </span>
                        <span className="text-sm text-slate-500">
                          {member.openTasks} open tasks
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">No risk summary yet. Generate one to see overdue and overloaded work.</p>
            )}
          </div>

          <div className="order-4 rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-base font-semibold text-slate-900">Recent activity</h2>

            <div className="mt-5 space-y-3">
              {dashboard.recentActivities.length === 0 && (
                <p className="text-sm text-slate-500">No activity yet.</p>
              )}

              {dashboard.recentActivities.map((item) => (
                <div
                  key={item.id}
                  className="py-1"
                >
                  <p className="text-sm font-medium text-slate-900">
                    {item.changedBy.fullName}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Changed <span className="font-medium">{item.fieldName}</span> in{' '}
                    <span className="font-medium">{item.task.taskCode}</span>
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

function StatCard({
  title,
  value,
  danger = false,
}: {
  title: string
  value: string
  danger?: boolean
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{title}</p>
      </div>

      <p className={`mt-2 text-2xl font-semibold ${danger ? 'text-red-600' : 'text-slate-900'}`}>{value}</p>
    </div>
  )
}

function BadgeTone({ value }: { value: 'good' | 'medium' | 'at_risk' }) {
  const styles =
    value === 'good'
      ? 'bg-emerald-50 text-emerald-700'
      : value === 'medium'
        ? 'bg-amber-50 text-amber-700'
        : 'bg-red-50 text-red-700'

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ${styles}`}>
      {value.replace('_', ' ')}
    </span>
  )
}
