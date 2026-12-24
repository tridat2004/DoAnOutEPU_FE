import { isOverdue, parseDueDate } from '../../../lib/due-date'
import { priorityColor } from '../../../lib/priority-colors'
import { TaskDetailModal } from '../../board/components/task-detail-modal'
import { useBoard, useMoveTask } from '../../board/hooks/use-board'
import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useDebouncedSearch } from '../../../lib/use-debounced-search'
import { useProjectDetail } from '../../projects/hooks/use-projects'
import {
  useProjectMembersForTask,
  useTaskPriorities,
  useTasks,
  useTaskStatuses,
} from '../hooks/use-tasks'
import { CreateTaskModal } from '../components/create-task-modal'
import { ChevronLeft, ChevronRight, ListTodo, Plus, Search, Filter, Flag, Users, X } from 'lucide-react'

export function TasksPage() {
  const { projectId = '' } = useParams()

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const board = useBoard(projectId)
  const moveTask = useMoveTask(projectId)
  const [page, setPage] = useState(1)
  const search = useDebouncedSearch(setPage)
  const keyword = search.keyword
  const [statusId, setStatusId] = useState('')
  const [priorityId, setPriorityId] = useState('')
  const [assigneeUserId, setAssigneeUserId] = useState('')
  const [openCreateModal, setOpenCreateModal] = useState(false)

  const { data: projectData } = useProjectDetail(projectId)
  const { data: statusesData } = useTaskStatuses()
  const { data: prioritiesData } = useTaskPriorities()
  const { data: membersData } = useProjectMembersForTask(projectId)

  const { data, isLoading, isError } = useTasks(projectId, {
    page,
    limit: 9,
    keyword: keyword || undefined,
    statusId: statusId || undefined,
    priorityId: priorityId || undefined,
    assigneeUserId: assigneeUserId || undefined,
  })

  const canCreate = projectData?.data.myPermissions?.includes('task.create') ?? false
  const hasFilters = Boolean(keyword || statusId || priorityId || assigneeUserId)
  const filterClass = 'filter-select h-9 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm font-medium text-slate-700 outline-none focus:border-blue-500'
  const tasks = useMemo(() => data?.data || [], [data])
  const meta = data?.meta
  const statuses = statusesData?.data || []
  const priorities = prioritiesData?.data || []
  const members = membersData?.data || []

  function handleFilterReset() {
    search.clear()
    setStatusId('')
    setPriorityId('')
    setAssigneeUserId('')
  }

  return (
    <div className="min-w-0 space-y-4">
      <section aria-label="Task list" className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <form onSubmit={search.submit} className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-3">
        <div className="mr-1 flex shrink-0 items-center gap-2">
          <ListTodo size={18} className="text-slate-500" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">Tasks</h2>
          {!isLoading && !isError && <span className="rounded-md bg-slate-200/60 px-2 py-0.5 text-xs font-medium text-slate-600">{meta?.total ?? tasks.length}</span>}
        </div>
          <div className="relative flex w-[210px] min-w-0 max-w-full items-center">
            <Search size={16} className="pointer-events-none absolute left-3 text-slate-400" aria-hidden="true" />
            <input aria-label="Search tasks" value={search.input} onChange={e => search.setInput(e.target.value)} placeholder="Search tasks..." className="h-9 w-full min-w-0 rounded-lg border border-slate-300 bg-white pl-9 pr-11 text-sm outline-none focus:border-blue-500" />
            {search.input && <button type="button" onClick={search.clear} aria-label="Clear search" className="absolute right-1 grid h-7 w-7 place-items-center rounded-md text-slate-500 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-blue-600"><X size={16} /></button>}
          </div>
          <div className="contents">
            <div className="relative w-[168px] max-w-full">
              <Filter size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select aria-label="Filter by status" value={statusId} onChange={e => { setPage(1); setStatusId(e.target.value) }} className={filterClass}>
              <option value="">All statuses</option>
              {statuses.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            </div>
            <div className="relative w-[168px] max-w-full">
              <Flag size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select aria-label="Filter by priority" value={priorityId} onChange={e => { setPage(1); setPriorityId(e.target.value) }} className={filterClass}>
              <option value="">All priorities</option>
              {priorities.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            </div>
            <div className="relative w-[168px] max-w-full">
              <Users size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select aria-label="Filter by assignee" value={assigneeUserId} onChange={e => { setPage(1); setAssigneeUserId(e.target.value) }} className={filterClass}>
              <option value="">All assignees</option>
              {members.map(member => <option key={member.user.id} value={member.user.id}>{member.user.fullName}</option>)}
            </select>
            </div>
            {hasFilters && <button type="button" onClick={handleFilterReset} className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"><X size={14} />Clear filters</button>}
          </div>
        {canCreate && <button type="button" onClick={() => setOpenCreateModal(true)} className="ml-auto inline-flex h-9 shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"><Plus size={16} />Create task</button>}
        </form>

        {isLoading ? <div role="status" aria-label="Loading tasks" className="space-y-4 p-5">{Array.from({length: 5}, (_, index) => <div key={index} className="h-10 animate-pulse rounded-lg bg-slate-100" />)}</div>
          : isError ? <div role="alert" className="m-4 rounded-lg bg-red-50 p-4 text-sm text-red-700">Unable to load the task list. Please try again.</div>
          : <>
            <div className="max-w-full overflow-x-auto">
              <table className="w-full min-w-[760px] table-fixed text-left text-sm">
                <caption className="sr-only">Project tasks</caption>
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <tr><th scope="col" className="w-[38%] px-5 py-3 font-medium">Task</th><th scope="col" className="w-[16%] px-4 py-3 font-medium">Status</th><th scope="col" className="w-[12%] px-4 py-3 font-medium">Priority</th><th scope="col" className="w-[20%] px-4 py-3 font-medium">Assignee</th><th scope="col" className="w-[14%] px-4 py-3 font-medium">Due date</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tasks.map(task => <tr key={task.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-4"><button type="button" onClick={() => setSelectedTaskId(task.id)} className="group block w-full min-w-0 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-blue-600"><span className="block text-[11px] font-medium tracking-wide text-slate-400">{task.taskCode}</span><span className="mt-1 block truncate font-medium text-slate-800 group-hover:text-blue-600" title={task.title}>{task.title}</span></button></td>
                    <td className="px-4 py-4"><span className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600"><span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{backgroundColor: task.status?.color || '#64748b'}} /><span className="truncate">{task.status?.name || 'No status'}</span></span></td>
                    <td className="px-4 py-4"><span className={`inline-block max-w-full truncate rounded-md px-2 py-1 text-xs font-medium ${priorityColor(task.priority?.code)}`}>{task.priority?.name || 'No priority'}</span></td>
                    <td className="px-4 py-4">{task.assignee ? <div className="flex min-w-0 items-center gap-2"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-blue-600 text-[10px] font-semibold text-white">{task.assignee.fullName.split(' ').map(part => part[0]).slice(0, 2).join('')}</span><span className="truncate text-xs text-slate-600" title={task.assignee.fullName}>{task.assignee.fullName}</span></div> : <span className="text-xs text-slate-400">Unassigned</span>}</td>
                    <td className="px-4 py-4 text-xs text-slate-500"><DueDate value={task.dueDate} done={task.status?.isDone} /></td>
                  </tr>)}
                </tbody>
              </table>
            </div>
            {tasks.length === 0 && <div className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center">
              <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-400">{hasFilters ? <Search size={22} /> : <ListTodo size={24} />}</span>
              <h3 className="text-base font-semibold text-slate-900">{hasFilters ? 'No matching tasks' : 'Your task list starts here'}</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">{hasFilters ? 'Try a different search or clear your filters to see more tasks.' : canCreate ? 'Use Create task above to add your first task and keep your team’s work in one place.' : 'Tasks added to this project will appear here.'}</p>
              {hasFilters && <button type="button" onClick={handleFilterReset} className="mt-4 rounded-lg px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50">Clear all filters</button>}
            </div>}
            {meta && tasks.length > 0 && <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-3">
              <p className="text-xs text-slate-500">{(meta.page - 1) * 9 + 1}–{Math.min(meta.page * 9, meta.total)} of {meta.total} tasks</p>
              <div className="flex items-center gap-2"><span className="mr-2 text-xs text-slate-500">Page {meta.page} of {meta.totalPages}</span><button type="button" aria-label="Previous page" disabled={meta.page <= 1} onClick={() => setPage(prev => Math.max(prev - 1, 1))} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ChevronLeft size={16} /></button><button type="button" aria-label="Next page" disabled={meta.page >= meta.totalPages} onClick={() => setPage(prev => prev + 1)} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ChevronRight size={16} /></button></div>
            </footer>}
          </>}
      </section>
      <TaskDetailModal open={!!selectedTaskId} projectId={projectId} taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)}
        availableStatuses={board.data?.data.columns.map(c=>({id:c.statusId,name:c.name})) ?? []}
        onChangeStatus={async (taskId,statusId)=>{await moveTask.mutateAsync({taskId,statusId,targetIndex:0})}} />
      {canCreate && <CreateTaskModal projectId={projectId} open={openCreateModal} onClose={() => setOpenCreateModal(false)} />}
    </div>
  )
}

function DueDate({ value, done }: { value?: string | null; done?: boolean }) {
  if (!value) return <span className="text-slate-400">No due date</span>
  const text = parseDueDate(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  return !done && isOverdue(value) ? <span className="inline-block whitespace-nowrap rounded bg-red-50 px-1.5 py-1 font-medium text-red-700">Overdue {text}</span> : text
}
