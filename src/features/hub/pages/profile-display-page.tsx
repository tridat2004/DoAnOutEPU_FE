import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Loader2, Upload, X } from 'lucide-react'
import { useAuthStore } from '../../auth/store/auth-store'
import { profileApi, profileError, type Profile, type SkillChoice } from '../../profile/profile.api'
import { SkillPicker } from '../../profile/skill-picker'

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
    {showImport && <CvImport existing={skills} onClose={() => setShowImport(false)} onApply={setSkills} />}
  </form>
}
function CvImport({ existing, onClose, onApply }: { existing: SkillChoice[]; onClose: () => void; onApply: (skills: SkillChoice[]) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  const [text, setText] = useState('')
  const [file,setFile]=useState<File|null>(null)
  const [suggested, setSuggested] = useState<SkillChoice[] | null>(null)
  const extract = useMutation({ mutationFn: () => file ? profileApi.extractFile(file) : profileApi.extract(text), onSuccess: data => setSuggested(data.skills) })
  return <dialog ref={ref} onCancel={e => { if (extract.isPending) e.preventDefault(); else onClose() }} className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl backdrop:bg-slate-900/40"><div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Import skills from CV</h2><button type="button" aria-label="Close import" disabled={extract.isPending} onClick={onClose}><X size={18} /></button></div><p className="mb-3 text-xs leading-5 text-slate-500">Upload a CV or paste its experience and skills sections. Files are read in memory and are not stored. This text is sent to the configured AI provider. Remove contact details you do not want to share.</p>
    <label className="mb-3 block text-xs">CV file (PDF, DOCX, TXT / up to 5 MB)<input type="file" accept=".pdf,.docx,.txt" disabled={extract.isPending} onChange={e=>{setFile(e.target.files?.[0]??null);setSuggested(null)}} className="mt-2 block w-full text-xs" /></label>
    <textarea aria-label="CV text" value={text} onChange={e => {setText(e.target.value);setSuggested(null)}} disabled={extract.isPending||!!file} maxLength={12000} rows={7} className="w-full rounded-lg border border-slate-300 p-3 text-sm" />
    <button type="button" disabled={extract.isPending || (!file && text.trim().length < 20)} onClick={() => extract.mutate()} className="my-3 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">{extract.isPending ? 'Reading CV...' : 'Extract skills'}</button>
    {extract.isError && <p role="alert" className="mb-3 text-sm text-red-600">{profileError(extract.error, 'Unable to import skills. Add them manually or try again.')}</p>}
    {suggested && <><p className="mb-3 text-xs text-slate-500">Review the skills and levels. Existing skills keep your current levels.</p><SkillPicker value={suggested} onChange={setSuggested} max={30} /><button type="button" onClick={() => { const merged = new Map(existing.map(s => [s.skillId, s])); for (const s of suggested) if (!merged.has(s.skillId)) merged.set(s.skillId, s); onApply([...merged.values()].slice(0, 50)); onClose() }} className="mt-4 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white">Use these skills</button></>}
  </dialog>
}
