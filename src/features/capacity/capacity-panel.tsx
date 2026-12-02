import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { capacityApi, type Capacity } from './capacity.api'
import { useTaskDetail, useUpdateTask } from '../tasks/hooks/use-tasks'
import { useProjectDetail } from '../projects/hooks/use-projects'
import { profileError } from '../profile/profile.api'
import type { TaskItem } from '../tasks/types/task.types'
export function CapacityNote({value}:{value:Capacity}) {
  return <div className={`mt-2 rounded-lg p-3 text-sm leading-6 ${value.overbookedDays ? 'bg-amber-50 text-amber-800' : 'bg-slate-50 text-slate-600'}`}>
    {value.status==='unknown' ? 'Availability unknown ? add dates and hours.' : <><strong>{value.overbookedDays ? `${value.overbookedDays} overloaded working days / ${value.overloadHours} excess hours` : `${value.availableHours}h available before assignment`}</strong><details className="mt-1"><summary className="cursor-pointer">Hours breakdown</summary><p>{value.allocatedHours}h allocated + {value.proposedHours}h proposed / {value.capacityHours}h capacity.</p></details></>}
    {value.unknownTasks>0 && <p>{value.unknownTasks} tasks missing dates/hours; estimate incomplete.</p>}
  </div>
}
export function SchedulePanel({projectId,taskId}:{projectId:string;taskId:string}) {
  const task=useTaskDetail(projectId,taskId),project=useProjectDetail(projectId)
  if (!task.data?.data) return null
  return <ScheduleForm key={taskId+task.data.data.updatedAt} projectId={projectId} task={task.data.data} editable={project.data?.data.myPermissions?.includes('task.update') ?? false}/>
}
function ScheduleForm({projectId,task,editable}:{projectId:string;task:TaskItem;editable:boolean}) {
  const [start,setStart]=useState(task.startDate ?? ''),[due,setDue]=useState(task.dueDate ?? '')
  const [estimate,setEstimate]=useState(task.estimatedHours?.toString() ?? ''),[remaining,setRemaining]=useState(task.remainingHours?.toString() ?? '')
  const update=useUpdateTask(projectId,task.id)
  const draft={startDate:start||null,dueDate:due||null,estimatedHours:estimate===''?null:Number(estimate),remainingHours:remaining===''?null:Number(remaining)}
  const preview=useMutation({mutationFn:()=>capacityApi.preview(projectId,task.id,draft)})
  const field='mt-1 h-9 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 text-sm disabled:bg-slate-50'
  return <section aria-label="Schedule and capacity" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4"><h3 className="text-base font-semibold">Schedule and capacity</h3>
    <form className="mt-3 space-y-3" onSubmit={e=>{e.preventDefault();update.mutate(draft)}}>
      <div className="grid grid-cols-2 gap-3">{[{label:'Start date',type:'date',value:start,set:setStart},{label:'Due date',type:'date',value:due,set:setDue},{label:'Estimated hours',type:'number',value:estimate,set:setEstimate},{label:'Remaining hours',type:'number',value:remaining,set:setRemaining}].map(f=><label key={f.label} className="min-w-0 text-sm text-slate-600">{f.label}<input aria-label={f.label} className={field} type={f.type} min={f.type==='number'?0:undefined} max={f.type==='number'?100000:undefined} step={f.type==='number'?1:undefined} value={f.value} onChange={e=>{f.set(e.target.value);preview.reset()}} disabled={!editable||update.isPending}/></label>)}</div>
      <details className="text-sm leading-6 text-slate-500"><summary className="cursor-pointer">How capacity works</summary><p>Remaining hours are spread over working days (Mon-Fri). Leave blank to use the estimate. Includes work across active projects; holidays and leave are not included.</p></details>
      {editable && <div className="flex flex-wrap gap-2"><button type="button" disabled={preview.isPending||update.isPending} onClick={()=>preview.mutate()} className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">{preview.isPending?'Checking...':'Check capacity'}</button><button disabled={update.isPending} className="rounded-lg bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-50">Save schedule</button></div>}
      {(preview.error||update.error) && <p role="alert" className="text-sm text-red-700">{profileError(preview.error||update.error)}</p>}
      {preview.data?.capacity && <CapacityNote value={preview.data.capacity}/>}{preview.data?.message && <p className="text-sm text-slate-500">{preview.data.message}</p>}
    </form></section>
}
export function CapacitySummary({projectId}:{projectId:string}) {
  const query=useQuery({queryKey:['capacity-summary',projectId],queryFn:()=>capacityApi.summary(projectId),retry:false})
  return <section className="rounded-xl border border-slate-200 bg-white p-4"><h2 className="text-base font-semibold">Capacity across projects</h2>
    {query.isLoading && <p className="mt-3 text-sm">Loading capacity...</p>}{query.isError && <p role="alert" className="mt-3 text-sm text-red-700">Unable to load capacity. <button onClick={()=>void query.refetch()} className="underline">Retry</button></p>}
    {query.data && <><p className="mt-1 text-sm text-slate-500">{query.data.startDate} to {query.data.endDate} / Estimated weekdays, excluding leave and holidays.</p>
    <div className="my-4 flex flex-wrap gap-3 text-sm">{[[query.data.unassigned,'unassigned tasks'],[query.data.overdue,'overdue tasks'],[query.data.missingSchedule,'tasks missing schedule/effort']].map(([n,label])=><span key={label} className="rounded-lg bg-slate-50 px-3 py-2"><strong>{n}</strong> {label}</span>)}</div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{query.data.members.map(m=><article key={m.id} className="min-w-0 rounded-lg border border-slate-100 p-3"><h3 className="truncate text-base font-semibold">{m.fullName}</h3><CapacityNote value={m.capacity}/></article>)}</div>{!query.data.members.length && <p className="text-sm text-slate-500">No active members.</p>}</>}
  </section>
}
