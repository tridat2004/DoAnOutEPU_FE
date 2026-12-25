import { useId, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, Plus, Search, X } from 'lucide-react'
import { SKILL_CATEGORIES, profileApi, profileError, type SkillChoice } from './profile.api'
import { LEVELS } from './skill-levels'
import { useAuthStore } from '../auth/store/auth-store'

/** Lists with more skills than this get a filter box. */
const FILTER_FROM = 8

export function SkillPicker({ value, onChange, disabled = false, max = 50, allowCreate = true, comfortable = false, showAdd = true, title = 'Your skills' }: { value: SkillChoice[]; onChange: (skills: SkillChoice[]) => void; disabled?: boolean; max?: number; allowCreate?: boolean; comfortable?: boolean; showAdd?: boolean; title?: string }) {
  const searchId = useId()
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const [category, setCategory] = useState('Backend')
  const [filter, setFilter] = useState('')
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const client = useQueryClient()
  // Only admins can add skills to the shared catalog (the API rejects it for everyone else).
  const isAdmin = useAuthStore(state => state.user?.systemRole === 'ADMIN')
  const canCreate = allowCreate && isAdmin
  const catalog = useQuery({ queryKey: ['skill-catalog'], queryFn: profileApi.catalog, staleTime: 60000 })
  const skills = useMemo(() => catalog.data ?? [], [catalog.data])
  const add = (id: string) => { if (!value.some(s => s.skillId === id) && value.length < max) onChange([...value, { skillId: id, level: 3 }]); setQuery(''); setFocused(false) }
  const create = useMutation({ mutationFn: () => profileApi.createSkill(query.trim(), category), onSuccess: async skill => { await client.invalidateQueries({ queryKey: ['skill-catalog'] }); add(skill.id) } })
  const matches = skills.filter(s => !value.some(v => v.skillId === s.id) && [s.name, ...(s.aliases ?? [])].some(name => name.toLowerCase().includes(query.toLowerCase()))).slice(0, 8)
  const setLevel = (skillId: string, level: number) => onChange(value.map(s => s.skillId === skillId ? { ...s, level } : s))

  // Selected skills grouped by category, so a long profile stays scannable instead of one endless column.
  const groups = useMemo(() => {
    const byId = new Map(skills.map(s => [s.id, s]))
    const needle = filter.trim().toLowerCase()
    const buckets = new Map<string, { skillId: string; level: number; name: string; pending: boolean }[]>()
    for (const selected of value) {
      const skill = byId.get(selected.skillId)
      const name = skill?.name ?? 'Loading…'
      if (needle && !name.toLowerCase().includes(needle)) continue
      const key = skill?.category ?? 'Other'
      buckets.set(key, [...(buckets.get(key) ?? []), { ...selected, name, pending: skill?.status === 'pending' }])
    }
    const order = (c: string) => { const i = (SKILL_CATEGORIES as readonly string[]).indexOf(c); return i === -1 ? SKILL_CATEGORIES.length : i }
    return [...buckets].sort((a, b) => order(a[0]) - order(b[0]) || a[0].localeCompare(b[0]))
      .map(([name, items]) => ({ name, items: items.sort((x, y) => x.name.localeCompare(y.name)) }))
  }, [value, skills, filter])
  const toggleGroup = (name: string) => setCollapsed(prev => { const next = new Set(prev); if (next.has(name)) next.delete(name); else next.add(name); return next })
  const bar = comfortable ? 'h-6 w-4' : 'h-6 w-3.5'

  return <div className={comfortable ? 'space-y-5' : 'space-y-4'}>
    {showAdd && <div className="relative" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
      <div className="mb-1.5 flex items-baseline justify-between">
        <label className={`block font-medium text-slate-700 ${comfortable ? 'text-sm' : 'text-xs'}`} htmlFor={searchId}>Add a skill</label>
        <span className="text-xs text-slate-400" aria-label={`${value.length} of ${max} skills chosen`}>{value.length}/{max}</span>
      </div>
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input id={searchId} value={query} disabled={disabled || value.length >= max} onFocus={() => setFocused(true)} onChange={e => { setQuery(e.target.value); setFocused(true) }} placeholder="Search skills to add..." autoComplete="off" maxLength={100} className={`w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm outline-none focus:border-blue-500 ${comfortable ? 'h-12' : 'h-10'}`} />
        {focused && !disabled && <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-60 overflow-auto rounded-lg border border-blue-200 bg-white p-1 shadow-lg">
          {catalog.isPending && <p className="p-2 text-xs text-slate-500">Loading skills...</p>}
          {matches.map(s => <button type="button" key={s.id} onClick={() => add(s.id)} className="flex w-full items-center justify-between rounded px-3 py-2 text-left text-xs hover:bg-blue-50"><span>{s.name}{s.status === 'pending' && <span className="ml-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">Pending review</span>}</span><span className="text-slate-400">{s.category}</span></button>)}
          {canCreate && query.trim() && !skills.some(s => [s.name, ...(s.aliases ?? [])].some(n => n.toLowerCase() === query.trim().toLowerCase())) && <button type="button" disabled={create.isPending || catalog.isError} onClick={() => create.mutate()} className="flex w-full items-center gap-1 rounded px-3 py-2 text-left text-xs font-medium text-blue-600 hover:bg-blue-50"><Plus size={13} />Add &quot;{query.trim()}&quot; as a new skill</button>}
          {!matches.length && !query.trim() && <p className="p-2 text-xs text-slate-500">No more skills to add.</p>}
          {!matches.length && query.trim() && !canCreate && <p className="p-2 text-xs text-slate-500">No matching skill. Ask an admin to add it to the catalog.</p>}
        </div>}
      </div>
    </div>}
    {(catalog.isError || create.isError) && <p role="alert" className="text-xs text-red-600">{profileError(create.error || catalog.error, 'Unable to load skills.')}</p>}

    {value.length > 0 && <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-800">{title} <span className="font-normal text-slate-400">({value.length})</span></h3>
        {value.length > FILTER_FROM && <label className="relative block w-44 sm:w-56">
          <span className="sr-only">Filter your skills</span>
          <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Filter list…" className="h-8 w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-7 text-xs outline-none focus:border-blue-500 focus:bg-white" />
          {filter && <button type="button" aria-label="Clear filter" onClick={() => setFilter('')} className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600"><X size={13} /></button>}
        </label>}
      </div>
      {groups.length === 0 && <p className="py-3 text-center text-sm text-slate-500">No skills match “{filter}”.</p>}
      {groups.map(group => {
        const closed = collapsed.has(group.name) && !filter
        return <section key={group.name}>
          <button type="button" aria-expanded={!closed} onClick={() => toggleGroup(group.name)} className="mb-1.5 flex w-full items-center gap-1.5 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 hover:text-slate-700">
            <ChevronDown size={13} className={`transition-transform ${closed ? '-rotate-90' : ''}`} />{group.name}<span className="font-normal normal-case text-slate-400">({group.items.length})</span>
          </button>
          {!closed && <ul className="flex flex-wrap gap-1.5">
            {group.items.map(item => <li key={item.skillId} title={`${item.name}: ${LEVELS[item.level - 1]} (${item.level} of 5)`} className="group flex items-center gap-2 rounded-lg border border-slate-200 bg-white py-0.5 pl-2.5 pr-1 text-sm text-slate-800 shadow-[0_1px_0_rgba(15,23,42,0.03)]">
              <span className="max-w-[11rem] truncate font-medium">{item.name}</span>
              {item.pending && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" title="Pending admin review" />}
              <div className="flex" role="group" aria-label={`Level for ${item.name}`}>
                {[1, 2, 3, 4, 5].map(level => <button key={level} type="button" disabled={disabled} aria-label={`${item.name} level ${level}`} aria-pressed={level === item.level} onClick={() => setLevel(item.skillId, level)} className={`flex items-center justify-center rounded-sm focus-visible:outline-2 focus-visible:outline-blue-600 ${bar}`}><span className={`h-1.5 w-2.5 rounded-sm ${level <= item.level ? 'bg-blue-600' : 'bg-slate-200 group-hover:bg-slate-300'}`} /></button>)}
              </div>
              <button type="button" disabled={disabled} aria-label={`Remove ${item.name}`} onClick={() => onChange(value.filter(s => s.skillId !== item.skillId))} className="rounded p-1 text-slate-300 hover:bg-red-50 hover:text-red-600"><X size={13} /></button>
            </li>)}
          </ul>}
        </section>
      })}
      <p className="text-[11px] text-slate-400">Click the bars to set a level, from {LEVELS[0]} to {LEVELS[4]}. Hover a skill for its level name.</p>
    </div>}

    {showAdd && <div className="space-y-2"><label className="flex items-center gap-2 text-xs text-slate-500">Quick add for <select aria-label="Skill category" value={category} disabled={disabled} onChange={e => setCategory(e.target.value)} className="select-sm rounded border border-slate-200 bg-white px-2 py-1 text-slate-700">{SKILL_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label><div className="flex flex-wrap gap-1.5">{skills.filter(s => s.category === category && !value.some(v => v.skillId === s.id)).slice(0, 6).map(s => <button key={s.id} type="button" disabled={disabled || value.length >= max} onClick={() => add(s.id)} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-blue-300 hover:bg-blue-50">+ {s.name}</button>)}</div></div>}
  </div>
}
