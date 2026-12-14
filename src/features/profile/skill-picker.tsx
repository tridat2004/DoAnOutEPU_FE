import { useId, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, X } from 'lucide-react'
import { profileApi, profileError, type SkillChoice } from './profile.api'
import { LEVELS } from './skill-levels'
import { useAuthStore } from '../auth/store/auth-store'
export function SkillPicker({ value, onChange, disabled = false, max = 50, allowCreate = true, comfortable = false, showAdd = true }: { value: SkillChoice[]; onChange: (skills: SkillChoice[]) => void; disabled?: boolean; max?: number; allowCreate?: boolean; comfortable?: boolean; showAdd?: boolean }) {
  const searchId = useId()
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const [category, setCategory] = useState('Backend')
  const client = useQueryClient()
  // Only admins can add skills to the shared catalog (the API rejects it for everyone else).
  const isAdmin = useAuthStore(state => state.user?.systemRole === 'ADMIN')
  const canCreate = allowCreate && isAdmin
  const catalog = useQuery({ queryKey: ['skill-catalog'], queryFn: profileApi.catalog, staleTime: 60000 })
  const skills = catalog.data ?? []
  const add = (id: string) => { if (!value.some(s => s.skillId === id) && value.length < max) onChange([...value, { skillId: id, level: 3 }]); setQuery(''); setFocused(false) }
  const create = useMutation({ mutationFn: () => profileApi.createSkill(query.trim(), category), onSuccess: async skill => { await client.invalidateQueries({ queryKey: ['skill-catalog'] }); add(skill.id) } })
  const matches = skills.filter(s => !value.some(v => v.skillId === s.id) && [s.name, ...(s.aliases ?? [])].some(name => name.toLowerCase().includes(query.toLowerCase()))).slice(0, 8)
  return <div className={comfortable ? 'space-y-5 [&_.text-xs]:text-sm [&_.text-sm]:text-base [&_span.w-24]:text-sm [&_input]:h-12 [&_button]:min-h-9 [&_button[aria-pressed]]:w-6' : 'space-y-4'}>
    {value.length > 0 && <div className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200">{value.map(selected => {
      const skill = skills.find(s => s.id === selected.skillId)
      return <div key={selected.skillId} className="flex flex-wrap items-center gap-3 px-3 py-3">
        <span className="min-w-0 flex-1 break-words text-sm font-medium text-slate-800">{skill?.name ?? 'Loading skill...'}</span>
        <div className={comfortable ? "flex flex-wrap items-center gap-2" : "flex items-center gap-2"}>
          <div className="flex gap-0.5" role="group" aria-label={`Level for ${skill?.name ?? 'skill'}`}>{[1, 2, 3, 4, 5].map(level => <button key={level} type="button" disabled={disabled} aria-label={`${skill?.name ?? 'Skill'} level ${level}`} aria-pressed={level === selected.level} onClick={() => onChange(value.map(s => s.skillId === selected.skillId ? { ...s, level } : s))} className="flex h-7 w-5 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-blue-600"><span className={`h-1.5 w-full rounded-sm ${level <= selected.level ? 'bg-blue-600' : 'bg-slate-200'}`} /></button>)}</div>
          <span className="w-24 text-[11px] text-slate-500">{LEVELS[selected.level - 1]}, {selected.level} of 5</span>
          <button type="button" disabled={disabled} aria-label={`Remove ${skill?.name ?? 'skill'}`} onClick={() => onChange(value.filter(s => s.skillId !== selected.skillId))} className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"><X size={14} /></button>
        </div>
      </div>
    })}</div>}
    {showAdd && <>
    <div className="relative" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
      <label className="mb-1.5 block text-xs font-medium text-slate-700" htmlFor={searchId}>Add a skill</label>
      <Search size={15} className="pointer-events-none absolute left-3 top-9 text-slate-400" />
      <input id={searchId} value={query} disabled={disabled || value.length >= max} onFocus={() => setFocused(true)} onChange={e => { setQuery(e.target.value); setFocused(true) }} placeholder="Search skills..." autoComplete="off" maxLength={100} className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-blue-500" />
      {focused && !disabled && <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-60 overflow-auto rounded-lg border border-blue-200 bg-white p-1 shadow-lg">
        {catalog.isPending && <p className="p-2 text-xs text-slate-500">Loading skills...</p>}
        {matches.map(s => <button type="button" key={s.id} onClick={() => add(s.id)} className="flex w-full items-center justify-between rounded px-3 py-2 text-left text-xs hover:bg-blue-50"><span>{s.name}</span><span className="text-slate-400">{s.category}</span></button>)}
        {canCreate && query.trim() && !skills.some(s => [s.name, ...(s.aliases ?? [])].some(n => n.toLowerCase() === query.trim().toLowerCase())) && <button type="button" disabled={create.isPending || catalog.isError} onClick={() => create.mutate()} className="flex w-full items-center gap-1 rounded px-3 py-2 text-left text-xs font-medium text-blue-600 hover:bg-blue-50"><Plus size={13} />Add &quot;{query.trim()}&quot; as a new skill</button>}
        {!matches.length && !query.trim() && <p className="p-2 text-xs text-slate-500">No more skills to add.</p>}
        {!matches.length && query.trim() && !canCreate && <p className="p-2 text-xs text-slate-500">No matching skill. Ask an admin to add it to the catalog.</p>}
      </div>}
    </div>
    {(catalog.isError || create.isError) && <p role="alert" className="text-xs text-red-600">{profileError(create.error || catalog.error, 'Unable to load skills.')}</p>}
    <div className="space-y-2"><label className="flex items-center gap-2 text-xs text-slate-500">Quick add for <select aria-label="Skill category" value={category} disabled={disabled} onChange={e => setCategory(e.target.value)} className="rounded border border-slate-200 bg-white px-2 py-1 text-slate-700">{['Backend', 'Frontend', 'Design', 'Data', 'AI', 'DevOps', 'QA', 'Other'].map(c => <option key={c}>{c}</option>)}</select></label><div className="flex flex-wrap gap-1.5">{skills.filter(s => s.category === category && !value.some(v => v.skillId === s.id)).slice(0, 5).map(s => <button key={s.id} type="button" disabled={disabled || value.length >= max} onClick={() => add(s.id)} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-blue-300 hover:bg-blue-50">+ {s.name}</button>)}</div></div>
    </>}
  </div>
}

