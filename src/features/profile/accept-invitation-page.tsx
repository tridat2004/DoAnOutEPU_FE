import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { profileApi, profileError, type InvitePreview, type SkillChoice } from './profile.api'
import { useAuthStore } from '../auth/store/auth-store'
import { logoutApi } from '../auth/api/auth.api'
import { LEVELS } from './skill-levels'
export function AcceptInvitationPage() {
  const { hash } = useLocation()
  const token = new URLSearchParams(hash.slice(1)).get('token') || ''
  const preview = useQuery({ queryKey: ['invitation-preview', token], queryFn: () => profileApi.preview(token), enabled: /^[a-f0-9]{64}$/.test(token), retry: false })
  return <main className="flex min-h-dvh items-center justify-center bg-slate-50 p-4"><div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h1 className="text-xl font-semibold">Join your project</h1>{!/^[a-f0-9]{64}$/.test(token) || preview.isError ? <p role="alert" className="mt-4 text-sm text-red-700">{profileError(preview.error, 'This invitation link is invalid.')}</p> : preview.isPending ? <p className="mt-4 text-sm text-slate-500">Loading invitation...</p> : <AcceptForm key={token} token={token} invite={preview.data} />}</div></main>
}
function AcceptForm({ token, invite }: { token: string; invite: InvitePreview }) {
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [skills, setSkills] = useState<SkillChoice[]>(invite.skills)
  const user = useAuthStore(s => s.user)
  const navigate = useNavigate()
  const client = useQueryClient()
  const clearAuth = useAuthStore(s => s.clearAuth)
  const switchAccount = useMutation({ mutationFn: logoutApi, onSuccess: () => { clearAuth(); client.clear(); window.location.reload() } })
  const accept = useMutation({ mutationFn: () => invite.hasAccount ? profileApi.accept(token) : profileApi.register({ token, fullName: name, username, password, skills }), onSuccess: data => { if (invite.hasAccount) navigate(`/projects/${data.projectId}/board`) } })
  if (user && user.email.toLowerCase() !== invite.email.toLowerCase()) return <div className="mt-4 space-y-4"><p className="text-sm text-slate-600">This invitation is for {invite.email}. Sign out of {user.email} to continue.</p>{switchAccount.isError && <p role="alert" className="text-sm text-red-700">{profileError(switchAccount.error, 'Unable to sign out. Please try again.')}</p>}<button disabled={switchAccount.isPending} onClick={() => switchAccount.mutate()} className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white">Sign out and continue</button></div>
  const field = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm'
  if (accept.isSuccess) return <div className="mt-5 space-y-4"><p role="status" className="text-sm text-emerald-700">Your account is ready and you have joined {invite.projectName}.</p><Link to="/login" className="inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white">Sign in</Link></div>
  return <form onSubmit={e => { e.preventDefault(); accept.mutate() }} className="mt-4 space-y-4"><p className="text-sm text-slate-600">You are invited to <strong>{invite.projectName}</strong> as <strong>{invite.role}</strong>.</p><p className="text-xs text-slate-500">{invite.email}</p>
    {invite.hasAccount ? <p className="text-sm text-slate-600">{user?.email.toLowerCase() === invite.email.toLowerCase() ? 'Accept to join with your current account. Your existing skills stay unchanged.' : 'Sign in with the invited email, then open this invitation link again.'}</p> : <fieldset disabled={accept.isPending} className="space-y-3"><label className="block text-xs font-medium">Display name<input required maxLength={150} value={name} onChange={e => setName(e.target.value)} className={field} /></label><label className="block text-xs font-medium">Username<input required minLength={3} maxLength={100} pattern="[a-zA-Z0-9._]+" value={username} onChange={e => setUsername(e.target.value)} className={field} /></label><label className="block text-xs font-medium">Password<input type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={password} onChange={e => setPassword(e.target.value)} className={field} /><span className="mt-1 block text-[11px] font-normal text-slate-500">At least 8 characters, including uppercase, lowercase, a number and a symbol.</span></label>
      {invite.skills.length > 0 && <div className="rounded-lg border border-slate-200 p-3"><h2 className="mb-2 text-xs font-semibold">Review your suggested skills</h2><p className="mb-3 text-xs text-slate-500">Adjust the levels or remove skills before accepting.</p>{skills.map(s => <div key={s.skillId} className="flex flex-wrap items-center gap-2 py-2"><span className="flex-1 text-xs">{invite.skills.find(i => i.skillId === s.skillId)?.name}</span><select aria-label={`Level for ${invite.skills.find(i => i.skillId === s.skillId)?.name}`} value={s.level} onChange={e => setSkills(skills.map(v => v.skillId === s.skillId ? { ...v, level: Number(e.target.value) } : v))} className="select-sm rounded border border-slate-200 p-1 text-xs">{LEVELS.map((level, i) => <option key={level} value={i + 1}>{level}</option>)}</select><button type="button" onClick={() => setSkills(skills.filter(v => v.skillId !== s.skillId))} className="text-xs text-red-600">Remove</button></div>)}</div>}
    </fieldset>}
    {accept.isError && <p role="alert" className="text-sm text-red-700">{profileError(accept.error)}</p>}
    {invite.hasAccount && user?.email.toLowerCase() !== invite.email.toLowerCase() ? <Link to="/login" className="inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm text-white">Sign in with invited account</Link> : <button disabled={accept.isPending} className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{accept.isPending ? 'Joining...' : invite.hasAccount ? 'Accept invitation' : 'Create account and join'}</button>}
  </form>
}


