import { capacityApi } from '../../capacity/capacity.api'
import { CapacityNote } from '../../capacity/capacity-panel'
import { CvImportDialog } from '../../profile/cv-import'
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Loader2, Upload, X } from 'lucide-react'
import { useAddProjectMember, useRoles } from '../hooks/use-projects'
import { profileApi, profileError, type SkillChoice } from '../../profile/profile.api'
import { SkillPicker } from '../../profile/skill-picker'
type Props = { projectId: string; open: boolean; onClose: () => void }
export function AddMemberModal(props: Props) { return props.open ? <MemberDialog {...props} /> : null }
function MemberDialog({ projectId, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  const [keyword, setKeyword] = useState('')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [roleId, setRoleId] = useState('')
  const [skills, setSkills] = useState<SkillChoice[]>([])
  const [showImport, setShowImport] = useState(false)
  const client = useQueryClient()
  useEffect(() => { const timer = setTimeout(() => setSearch(keyword.trim()), 300); return () => clearTimeout(timer) }, [keyword])
  const users = useQuery({ queryKey: ['member-candidates', projectId, search], queryFn: () => profileApi.candidates(projectId, search), enabled: search.length >= 2, retry: false })
  const suggestions = useQuery({queryKey:['member-suggestions',projectId],queryFn:()=>capacityApi.members(projectId),retry:false})
  const roles = useRoles()
  const selectedRole = roleId || roles.data?.data.find(r => r.code === 'member')?.id || ''
  const candidate = users.data?.find(u => u.id === selectedId) ?? users.data?.find(u => u.email.toLowerCase() === keyword.trim().toLowerCase())
  const settled = search === keyword.trim() && !users.isFetching && !users.isError && users.isSuccess
  const canInvite = settled && !candidate && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(keyword.trim())
  const add = useAddProjectMember(projectId)
  const invite = useMutation({ mutationFn: () => profileApi.invite(projectId, keyword.trim(), selectedRole, skills), onSuccess: () => { void client.invalidateQueries({ queryKey: ['project-invitations', projectId] }) } })
  const busy = add.isPending || invite.isPending
  async function submit() {
    if (busy || !selectedRole || !settled) return
    if (candidate && !candidate.alreadyMember) {
      try { await add.mutateAsync({ userId: candidate.id, roleId: selectedRole }); void client.invalidateQueries({ queryKey: ['member-candidates', projectId] }); void client.invalidateQueries({queryKey:['member-suggestions',projectId]}); void client.invalidateQueries({queryKey:['capacity-summary',projectId]}); onClose() } catch { /* rendered below */ }
    } else if (canInvite) invite.mutate()
  }
  return <dialog ref={ref} onCancel={e => { if (busy) e.preventDefault(); else onClose() }} aria-labelledby="add-member-title" className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl backdrop:bg-slate-900/50">
    <div className="mb-5 flex items-center justify-between"><h2 id="add-member-title" className="text-base font-semibold text-slate-900">Add member</h2><button type="button" aria-label="Close add member" disabled={busy} onClick={onClose} className="rounded-lg bg-slate-50 p-2 text-slate-500 hover:bg-slate-100"><X size={16} /></button></div>
    {invite.isSuccess ? <div className="space-y-4 py-4"><p role="status" className="flex items-center gap-2 text-sm text-emerald-700"><Check size={18} />Invitation sent to {invite.data.email}.</p><p className="text-xs leading-5 text-slate-500">They have 7 days to accept and review their skills. You can revoke the invitation from Members.</p><button type="button" onClick={onClose} className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Done</button></div> : <form onSubmit={e => { e.preventDefault(); void submit() }} className="space-y-4">
      <label className="block text-xs font-medium text-slate-700">Email or username<input autoFocus value={keyword} maxLength={150} disabled={busy} onChange={e => { setKeyword(e.target.value); setSelectedId(''); setSkills([]); add.reset(); invite.reset() }} placeholder="name@example.com" className="mt-2 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-500" /></label>
      {!keyword && <section aria-label="Suggested members" className="space-y-2"><h3 className="text-xs font-semibold text-slate-700">Suggested for this project</h3>
        {suggestions.isLoading && <p className="text-xs text-slate-500">Checking skills and availability...</p>}
        {suggestions.isError && <p className="text-xs text-slate-500">Suggestions unavailable. You can still search by email. <button type="button" onClick={()=>void suggestions.refetch()} className="underline">Retry</button></p>}
        <p className="text-[11px] leading-5 text-slate-500">{suggestions.data?.message}</p>
        {!!suggestions.data?.incompleteTasks && <p className="text-[11px] text-amber-700">{suggestions.data.incompleteTasks} tasks need current skill requirements; matches may be incomplete.</p>}
        {suggestions.data?.candidates?.map(person=><article key={person.id} className="rounded-lg border border-slate-200 p-3"><div className="flex items-center justify-between gap-2"><span className="min-w-0 break-words text-xs font-semibold">{person.fullName}</span><button type="button" disabled={busy} onClick={()=>{setKeyword(person.email);setSelectedId(person.id);setSkills([])}} className="shrink-0 rounded-lg border border-slate-200 px-2 py-1 text-xs">Select</button></div><p className="mt-1 text-[11px] text-slate-500">{person.matchedSkills.join(', ')} / {Math.round(person.skillScore*100)}% skill fit</p><CapacityNote value={person.capacity}/></article>)}
      </section>}
      {(!settled && search.length >= 2 && !users.isError) && <p role="status" className="text-xs text-slate-500">Looking for an account...</p>}
      {users.isError && <p role="alert" className="text-xs text-red-600">Unable to search users. Try again.</p>}
      {settled && !candidate && (users.data?.length ?? 0) > 0 && <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200">{users.data?.map(u => <button type="button" disabled={busy || u.alreadyMember} key={u.id} onClick={() => setSelectedId(u.id)} className="block w-full px-3 py-2 text-left text-xs hover:bg-blue-50 disabled:opacity-50"><span className="block font-medium">{u.fullName} {u.alreadyMember && '(Already a member)'}</span><span className="text-slate-500">{u.email}</span></button>)}</div>}
      {settled && candidate && <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center gap-2"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-600 text-xs font-semibold text-white">{candidate.fullName.split(' ').map(n => n[0]).slice(0, 2).join('')}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{candidate.fullName}</p><p className="truncate text-xs text-slate-500">{candidate.email}</p></div><span className="rounded bg-emerald-50 px-1.5 py-1 text-[10px] font-medium text-emerald-700">{candidate.alreadyMember ? 'Already a member' : 'Existing user'}</span></div>
        <div><p className="mb-2 text-xs font-medium text-slate-600">Skills from their profile</p><div className="flex flex-wrap gap-1">{candidate.skills.length ? candidate.skills.map(s => <span key={s.id} className="rounded bg-blue-50 px-2 py-1 text-[11px] text-blue-700">{s.skillName} {s.level}</span>) : <span className="text-xs text-slate-400">No skills added yet</span>}</div></div>
        {candidate.bio && <p className="break-words text-xs leading-5 text-slate-500">{candidate.bio}</p>}<p className="text-[11px] leading-4 text-slate-500">Read only here. Skill changes belong to their shared profile.</p>
      </div>}
      {canInvite && <div className="space-y-3"><p className="text-xs text-slate-500">No account found. Send an email invitation.</p><section aria-label="Suggested skills" className="space-y-3 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between gap-2"><h3 className="text-xs font-semibold text-slate-700">Suggested skills <span className="font-normal text-slate-400">· optional</span></h3><button type="button" disabled={busy} onClick={() => setShowImport(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"><Upload size={13} />Import from CV</button></div>
          <SkillPicker title="Selected skills" value={skills} onChange={setSkills} max={30} disabled={busy} />
          <p className="text-[11px] leading-5 text-slate-500">They can confirm or change these skills when accepting. These suggestions are not verified skills.</p>
        </section>
        {showImport && <CvImportDialog projectId={projectId} existing={skills} max={30} title="Import skills for invitee" onApply={setSkills} onClose={() => setShowImport(false)} />}</div>}
      {settled && !candidate && !canInvite && !users.data?.length && <p className="text-xs text-slate-500">No matching account. Enter a full email address to invite someone new.</p>}
      <label className="block text-xs font-medium text-slate-700">Role in this project<select aria-label="Role in this project" value={selectedRole} disabled={busy || roles.isLoading} onChange={e => setRoleId(e.target.value)} className="mt-2 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"><option value="">Select a role</option>{roles.data?.data.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
      {(add.error || invite.error || roles.error) && <p role="alert" className="rounded-lg bg-red-50 p-3 text-xs leading-5 text-red-700">{profileError(add.error || invite.error || roles.error, 'Unable to add member.')}</p>}
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" disabled={busy} onClick={onClose} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600">Cancel</button><button disabled={busy || !settled || !selectedRole || !(canInvite || (candidate && !candidate.alreadyMember))} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{busy && <Loader2 size={14} className="animate-spin" />}{canInvite ? 'Send invite' : 'Add to project'}</button></div>
    </form>}
  </dialog>
}
