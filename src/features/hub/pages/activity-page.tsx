import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, History, SlidersHorizontal } from 'lucide-react'
import { useActivities } from '../../activity/hooks/use-activity'
import type { ActivityItem } from '../../activity/api/activity.api'
import { TaskDetailModal } from '../../board/components/task-detail-modal'

const actions: Record<string,string> = {
  project_created:'Created a project',project_updated:'Updated a project',project_archived:'Archived a project',project_unarchived:'Unarchived a project',project_deleted:'Deleted a project',project_restored:'Restored a project',
  board_created:'Created a board',board_updated:'Updated a board',board_deleted:'Deleted a board',board_column_created:'Added a column',board_column_updated:'Updated a column',board_column_reordered:'Reordered columns',board_column_deleted:'Deleted a column',
  task_created:'Created a task',task_updated:'Updated a task',task_status_changed:'Changed task status',task_moved:'Moved a task',task_deleted:'Deleted a task',task_restored:'Restored a task',task_assignee_changed:'Changed assignee',task_commented:'Commented on a task',project_member_added:'Added a member',project_member_removed:'Removed a member',
}
const text=(value:unknown)=>typeof value==='string'?value:''
function description(item:ActivityItem) {
  const meta=item.metadata ?? {}
  const target=text(meta.taskCode)||text(meta.boardName)||text(meta.columnName)||text(meta.title)||text(meta.projectName)
  const transition=text(meta.oldStatus)&&text(meta.newStatus)?`${text(meta.oldStatus)} → ${text(meta.newStatus)}`:''
  if(actions[item.actionType])return [actions[item.actionType],target,transition].filter(Boolean).join(' · ')
  const actor=item.actor?.fullName
  return actor && item.message.startsWith(actor+' ')?item.message.slice(actor.length).trim():item.message
}
function dayLabel(value:string) {
  const date=new Date(value)
  return Number.isNaN(date.getTime())?'Unknown date':date.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})
}
export function ActivityPage() {
  const [page,setPage]=useState(1),[actionType,setActionType]=useState('')
  const [selected,setSelected]=useState<{projectId:string;taskId:string}|null>(null)
  const {data,isLoading,isError,refetch}=useActivities({page,limit:12,actionType:actionType||undefined})
  const groups=new Map<string,ActivityItem[]>()
  for(const item of data?.data ?? []){const day=dayLabel(item.createdAt);groups.set(day,[...(groups.get(day)??[]),item])}
  const meta=data?.meta
  return <div className="mx-auto w-full min-w-0 max-w-6xl space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-base text-slate-500">Updates across your projects.</p></div><label className="flex max-w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2"><SlidersHorizontal size={18} className="shrink-0 text-slate-400"/><select aria-label="Activity type" value={actionType} onChange={e=>{setPage(1);setActionType(e.target.value)}} className="filter-select h-8 min-w-0 max-w-full bg-white text-sm font-medium text-slate-700 outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><option value="">All activity</option>{Object.entries(actions).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></header>
    {isLoading && <div role="status" aria-label="Loading activity" className="space-y-3">{[1,2,3].map(i=><div key={i} className="h-24 animate-pulse rounded-xl bg-slate-100"/>)}</div>}
    {isError && <div role="alert" className="rounded-xl bg-red-50 p-5 text-sm text-red-700">Unable to load activity. <button onClick={()=>void refetch()} className="ml-2 underline">Retry</button></div>}
    {!isLoading&&!isError&&groups.size===0 && <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center"><History size={28} className="mx-auto mb-4 text-slate-400"/><h2 className="text-lg font-semibold">{actionType?'No matching activity':'No activity yet'}</h2><p className="mt-2 text-sm text-slate-500">{actionType?'Choose another activity type.':'Project updates will appear here.'}</p>{actionType&&<button onClick={()=>{setPage(1);setActionType('')}} className="mt-4 text-sm font-medium text-blue-600">Clear filter</button>}</div>}
    {!isLoading&&!isError&&Array.from(groups,([day,items])=><section key={day} aria-label={day}><h2 className="mb-3 flex items-center gap-3 text-sm font-semibold text-slate-600">{day}<span className="rounded-full bg-slate-200/60 px-2 py-0.5 text-xs">{items.length}</span></h2><ol className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">{items.map(item=>{
      const taskId=text(item.metadata?.taskId)||(item.targetType==='task'?item.targetId:null)
      const deleted=['task_deleted','project_deleted','board_deleted'].includes(item.actionType)
      const projectUrl=item.project?`/projects/${item.project.id}/${item.targetType==='board'||item.targetType==='board_column'?'board':'summary'}`:null
      return <li key={item.id} className="flex items-start gap-4 p-5 sm:px-6 sm:py-5"><span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-blue-50 text-base font-semibold text-blue-700">{(item.actor?.fullName||'System').split(' ').map(n=>n[0]).slice(0,2).join('')}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><span className="break-words text-base font-semibold text-slate-900">{item.actor?.fullName||'System'}</span><time dateTime={item.createdAt} title={new Date(item.createdAt).toLocaleString('en-US')} className="shrink-0 text-sm text-slate-500">{new Date(item.createdAt).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'})}</time></div><p className="mt-1 break-words text-base leading-7 text-slate-600">{description(item)}</p><div className="mt-3 flex flex-wrap items-center gap-3">{item.project&&<span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{item.project.projectKey}</span>}{!deleted&&item.project&&taskId?<button onClick={()=>setSelected({projectId:item.project!.id,taskId})} className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline">Open task<ArrowUpRight size={15}/></button>:!deleted&&projectUrl?<Link to={projectUrl} className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline">Open project<ArrowUpRight size={15}/></Link>:null}</div></div></li>
    })}</ol></section>)}
    {meta&&meta.totalPages>1&&<footer className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500"><p>Page {meta.page} of {meta.totalPages} · {meta.total} activities</p><div className="flex gap-2"><button disabled={!meta.hasPreviousPage} onClick={()=>setPage(p=>Math.max(1,p-1))} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-700 disabled:opacity-40">Previous</button><button disabled={!meta.hasNextPage} onClick={()=>setPage(p=>p+1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-700 disabled:opacity-40">Next</button></div></footer>}
    {selected&&<TaskDetailModal open projectId={selected.projectId} taskId={selected.taskId} onClose={()=>setSelected(null)}/>}
  </div>
}
