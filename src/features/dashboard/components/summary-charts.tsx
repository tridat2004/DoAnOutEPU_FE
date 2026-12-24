import { useId, type CSSProperties, type ReactNode } from 'react'
import type {
  DashboardPriorityItem,
  DashboardTaskStatusItem,
  DashboardWorkloadItem,
} from '../api/dashboard.api'

// Same fallback as a board column without a colour.
const DEFAULT_STATUS_COLOR = '#64748b'
const OPEN_COLOR = '#257de0'
const DONE_COLOR = '#c2c2c2'

const tasks = (count: number) => `${count} ${count === 1 ? 'task' : 'tasks'}`
const percent = (count: number, total: number) => `${Math.round((count / Math.max(1, total)) * 100)}%`

/** Whether dark text reads better than white on this #rrggbb colour (WCAG relative luminance). */
function isLight(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179
}

export function StatusChart({ items, total }: { items: DashboardTaskStatusItem[]; total: number }) {
  // Each status keeps its board column's colour. The legend and table name them, so colour is never the only cue.
  const parts = items.map((item) => ({ ...item, fill: item.color ?? DEFAULT_STATUS_COLOR }))
  const visible = parts.filter((part) => part.count > 0)

  return (
    <ChartCard
      title="Tasks by status"
      empty={total === 0}
      columns={['Status', 'Tasks', 'Share']}
      rows={items.map((item) => [item.name, item.count, percent(item.count, total)])}
    >
      <ul aria-label="Tasks by status" className="flex gap-0.5">
        {visible.map((part, index) => (
          <Mark
            key={part.id}
            label={`${part.name}: ${tasks(part.count)} (${percent(part.count, total)})`}
            className="h-7 min-w-1"
            tooltipSide={index > 0 && index >= visible.length / 2 ? 'right' : 'left'}
            style={{ flexGrow: part.count, flexBasis: 0 }}
          >
            <span className="flex h-full items-center rounded" style={{ background: part.fill }}>
              {part.count / total >= 0.08 && (
                <span className={`pl-2 text-xs font-semibold ${isLight(part.fill) ? 'text-[#0b0b0b]' : 'text-white'}`}>
                  {part.count}
                </span>
              )}
            </span>
          </Mark>
        ))}
      </ul>
      <Legend items={parts.map((part) => ({ name: part.name, color: part.fill }))} />
    </ChartCard>
  )
}

export function PriorityChart({ items, total }: { items: DashboardPriorityItem[]; total: number }) {
  const max = Math.max(1, ...items.map((item) => item.count))

  return (
    <ChartCard
      title="Tasks by priority"
      empty={total === 0}
      columns={['Priority', 'Tasks', 'Share']}
      rows={items.map((item) => [item.name, item.count, percent(item.count, total)])}
    >
      <ul aria-label="Tasks by priority" className="space-y-1">
        {items.map((item) => (
          <BarRow
            key={item.id}
            name={item.name}
            value={item.count}
            label={`${item.name}: ${tasks(item.count)} (${percent(item.count, total)})`}
          >
            <Bar segments={[{ value: item.count, color: OPEN_COLOR }]} max={max} />
          </BarRow>
        ))}
      </ul>
    </ChartCard>
  )
}

export function WorkloadChart({ items }: { items: DashboardWorkloadItem[] }) {
  const rows = [...items].sort((a, b) => b.workload.openTasks - a.workload.openTasks
    || b.workload.totalAssignedTasks - a.workload.totalAssignedTasks)
  const max = Math.max(1, ...rows.map((row) => row.workload.totalAssignedTasks))

  return (
    <ChartCard
      title="Workload"
      subtitle="Tasks assigned to each member. The number is what is still open."
      empty={rows.length === 0}
      emptyText="No members yet."
      columns={['Member', 'Open', 'Done', 'Assigned']}
      rows={rows.map(({ user, workload }) => [
        user.fullName, workload.openTasks, workload.doneTasks, workload.totalAssignedTasks,
      ])}
    >
      <ul aria-label="Workload by member" className="space-y-1">
        {rows.map(({ memberId, user, workload }) => (
          <BarRow
            key={memberId}
            name={user.fullName}
            value={workload.openTasks}
            label={`${user.fullName}: ${workload.openTasks} open, ${workload.doneTasks} done`}
          >
            <Bar
              max={max}
              segments={[
                { value: workload.openTasks, color: OPEN_COLOR },
                { value: workload.doneTasks, color: DONE_COLOR },
              ]}
            />
          </BarRow>
        ))}
      </ul>
      <Legend items={[{ name: 'Open', color: OPEN_COLOR }, { name: 'Done', color: DONE_COLOR }]} />
    </ChartCard>
  )
}

function ChartCard({ title, subtitle, empty, emptyText = 'No tasks yet.', columns, rows, children }: {
  title: string
  subtitle?: string
  empty: boolean
  emptyText?: string
  columns: string[]
  rows: (string | number)[][]
  children: ReactNode
}) {
  const titleId = useId()

  return (
    <section aria-labelledby={titleId} className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
      <h2 id={titleId} className="text-base font-semibold text-slate-900">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      {empty ? (
        <p className="mt-4 text-sm text-slate-500">{emptyText}</p>
      ) : (
        <>
          <div className="mt-4">{children}</div>
          <details className="mt-4 text-sm text-slate-600">
            <summary className="w-fit cursor-pointer rounded text-slate-500 hover:text-slate-700">View as table</summary>
            <table className="mt-2 w-full tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  {columns.map((column, index) => (
                    <th key={column} scope="col" className={`py-1.5 font-medium ${index ? 'text-right' : 'text-left'}`}>
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-slate-100 last:border-0">
                    {row.map((cell, index) => (
                      <td key={index} className={`py-1.5 ${index ? 'text-right' : 'text-left'}`}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </section>
  )
}

/** A hoverable, focusable chart mark. Its tooltip text is also its accessible name. */
function Mark({ label, className = '', style, tooltipSide = 'left', children }: {
  label: string
  tooltipSide?: 'left' | 'right'
  className?: string
  style?: CSSProperties
  children: ReactNode
}) {
  return (
    <li
      tabIndex={0}
      aria-label={label}
      className={`group relative rounded outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${className}`}
      style={style}
    >
      {children}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-full z-10 mb-1.5 hidden whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-lg group-hover:block group-focus-visible:block ${tooltipSide === 'right' ? 'right-0' : 'left-0'}`}
      >
        {label}
      </span>
    </li>
  )
}

function BarRow({ name, value, label, children }: {
  name: string
  value: number
  label: string
  children: ReactNode
}) {
  return (
    <Mark
      label={label}
      className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)_1.5rem] items-center gap-3 py-1 hover:bg-slate-50"
    >
      <span className="truncate text-sm text-slate-700">{name}</span>
      {children}
      <span className="text-right text-sm font-medium tabular-nums text-slate-900">{value}</span>
    </Mark>
  )
}

function Bar({ segments, max }: { segments: { value: number; color: string }[]; max: number }) {
  return (
    <span className="flex h-4 gap-0.5 border-l border-[#c2c2c2]">
      {segments.filter((segment) => segment.value > 0).map((segment) => (
        <span
          key={segment.color}
          className="h-full last:rounded-r"
          style={{ width: `${(segment.value / max) * 100}%`, background: segment.color }}
        />
      ))}
    </span>
  )
}

function Legend({ items }: { items: { name: string; color: string }[] }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
      {items.map((item) => (
        <li key={item.name} className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm" style={{ background: item.color }} />
          {item.name}
        </li>
      ))}
    </ul>
  )
}
