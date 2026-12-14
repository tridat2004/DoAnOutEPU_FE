import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Loader2, Upload } from 'lucide-react'
import { useAuthStore } from '../../auth/store/auth-store'
import { profileApi, profileError, type Profile, type SkillChoice } from '../../profile/profile.api'
import { SkillPicker } from '../../profile/skill-picker'
import { CvImportDialog } from '../../profile/cv-import'

export function ProfileDisplayPage() {
  const profile = useQuery({ queryKey: ['my-profile'], queryFn: profileApi.get, retry: false })
  return <div className="mx-auto w-full max-w-6xl space-y-6">
    {profile.isPending ? <p role="status" className="text-sm text-slate-500">Loading profile...</p> : profile.isError ? <div role="alert" className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">{profileError(profile.error, 'Unable to load profile.')}<button onClick={() => void profile.refetch()} className="ml-3 underline">Retry</button></div> : <ProfileForm key={profile.data.id} profile={profile.data} />}
  </div>
}
function ProfileForm({ profile }: { profile: Profile }) {
  const [name, setName] = useState(profile.fullName)
  const [bio, setBio] = useState(profile.bio)
  const [hours, setHours] = useState(String(profile.availabilityHours))
  const [skills, setSkills] = useState<SkillChoice[]>(profile.skills.map(({ skillId, level }) => ({ skillId, level })))
  const [showImport, setShowImport] = useState(false)
  const client = useQueryClient()
  const user = useAuthStore(s => s.user)
  const setUser = useAuthStore(s => s.setUser)
  const [saved, setSaved] = useState(false)
  const [version, setVersion] = useState(profile.version)
  const save = useMutation({ mutationFn: () => profileApi.save({ fullName: name.trim(), bio, availabilityHours: Number(hours), version, skills }), onSuccess: data => {
    if (user) setUser({ ...user, fullName: data.fullName })
    // Keep the local form and update its version through the cache; next edits mount the latest data.
    setVersion(data.version)
    client.setQueryData(['my-profile'], data)
    void client.invalidateQueries({ queryKey: ['project-members'] })
    void client.invalidateQueries({ queryKey: ['member-candidates'] })
    void client.invalidateQueries({ queryKey: ['assignee-recommendation'] })
    void client.invalidateQueries({ queryKey: ['capacity-summary'] })
    void client.invalidateQueries({ queryKey: ['member-suggestions'] })
    void client.invalidateQueries({ queryKey: ['people-directory'] })
  } })
  const field = 'w-full min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base outline-none focus:border-blue-500 disabled:bg-slate-50'
  const validHours = hours !== '' && Number.isInteger(Number(hours)) && Number(hours) >= 0 && Number(hours) <= 168
  return <form onSubmit={e => { e.preventDefault(); setSaved(true); save.mutate() }} className="grid min-w-0 gap-6 lg:grid-cols-12">
    <fieldset disabled={save.isPending} className="col-span-full flex min-w-0 flex-wrap items-center gap-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-8">
      <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-emerald-600 text-2xl font-semibold text-white">{name.trim()[0]?.toUpperCase() || 'U'}</span>
      <label className="min-w-0 flex-1 basis-60 text-sm font-medium text-slate-600">Display name<input required maxLength={150} value={name} onChange={e => setName(e.target.value)} className={`mt-2 ${field}`} /></label>
      <label className="min-w-0 flex-1 basis-60 text-sm font-medium text-slate-600">Email<input readOnly value={profile.email} className={`mt-2 ${field} !bg-slate-50 text-slate-500`} /></label>
    </fieldset>
    <section className="min-w-0 self-start rounded-2xl border border-slate-200 bg-white p-4 sm:p-8 lg:col-span-7">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">Skills</h2><p className="mt-2 text-sm leading-6 text-slate-500">Choose your skills and proficiency levels.</p></div><button type="button" disabled={save.isPending} onClick={() => setShowImport(true)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"><Upload size={14} />Import from CV</button></div>
      <SkillPicker comfortable value={skills} onChange={setSkills} disabled={save.isPending} />
    </section>
    <fieldset disabled={save.isPending} className="min-w-0 space-y-6 self-start rounded-2xl border border-slate-200 bg-white p-4 sm:p-8 lg:col-span-5">
      <h2 className="text-lg font-semibold">Experience and availability</h2>
      <label className="block text-sm font-medium text-slate-700">About my experience<textarea value={bio} onChange={e => setBio(e.target.value)} rows={6} maxLength={2000} placeholder="Describe the projects and technologies you have worked with..." className={`mt-2 resize-y ${field}`} /><span className="mt-2 block text-sm font-normal text-slate-500">A short introduction for project managers.</span></label>
      <label className="block text-sm font-medium text-slate-700">Available hours per week<input type="number" required min={0} max={168} step={1} value={hours} onChange={e => setHours(e.target.value)} className={`mt-2 block max-w-32 ${field}`} /><span className="mt-2 block text-sm font-normal text-slate-500">Total weekly capacity across all projects.</span></label>
    </fieldset>
    {save.isError && <p role="alert" className="col-span-full text-sm text-red-600">{profileError(save.error)}</p>}
    <div className="col-span-full flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Skills are self-reported. Changes apply across your projects.</p><button disabled={save.isPending || !name.trim() || !validHours} className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-base font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{save.isPending && <Loader2 size={15} className="animate-spin" />}Save changes</button></div>
    {saved && save.isSuccess && <p role="status" className="col-span-full flex gap-2 text-sm text-emerald-700"><Check size={16} />Profile saved.</p>}
    {showImport && <CvImportDialog existing={skills} max={50} onClose={() => setShowImport(false)} onApply={setSkills} />}
  </form>
}
