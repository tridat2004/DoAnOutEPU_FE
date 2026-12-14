import { useEffect, useRef, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ChevronRight, Clock, FolderKanban, ListTodo, Search, Users, X } from 'lucide-react'
import { api } from '../../../lib/axios'
import { profileError } from '../../profile/profile.api'

type Skill = { id: string; name: string; level: number }
type Person = { id: string; fullName: string; username: string; email: string; isActive: boolean; systemRole: string; bio: string; availabilityHours: number | null; projectCount: number; openTasks: number; skills: Skill[] }
type Directory = { data: Person[]; meta: { total: number; page: number; limit: number; totalPages: number }; scope: string }

const AVATAR_TONES = ['bg-teal-100 text-teal-800', 'bg-sky-100 text-sky-800', 'bg-amber-100 text-amber-800', 'bg-rose-100 text-rose-800', 'bg-violet-100 text-violet-800', 'bg-lime-100 text-lime-800']
const initials = (name: string) => name.split(' ').filter(Boolean).map(n => n[0]).slice(0, 2).join('').toUpperCase()
const toneFor = (id: string) => AVATAR_TONES[[...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % AVATAR_TONES.length]
const byLevel = (skills: Skill[]) => [...skills].sort((a, b) => b.level - a.level || a.name.localeCompare(b.name))
const VISIBLE_SKILLS = 3

export function WorkspaceMembersPage() {
  const [input, setInput] = useState(''), [keyword, setKeyword] = useState(''), [page, setPage] = useState(1), [selected, setSelected] = useState<Person | null>(null)
  useEffect(() => { if (input.trim() === keyword) return; const timer = setTimeout(() => { setKeyword(input.trim()); setPage(1) }, 300); return () => clearTimeout(timer) }, [input, keyword])
  const query = useQuery({ queryKey: ['people-directory', keyword, page], queryFn: async () => (await api.get<Directory>('/users/directory', { params: { keyword, page, limit: 12 } })).data, placeholderData: keepPreviousData, retry: false })
  const total = query.data?.meta.total ?? 0
  const scopeText = query.data?.scope === 'shared-projects' ? 'in your active projects' : 'in the workspace'

  return <div className="mx-auto w-full min-w-0 max-w-[1480px] space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-600" aria-live="polite">
        {query.data ? <><span className="font-semibold text-slate-900">{total} {total === 1 ? 'person' : 'people'}</span> {keyword ? <>matching “{keyword}”</> : scopeText}</> : 'Loading people…'}
      </p>
      <div className="relative w-full sm:w-80">
        <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input aria-label="Search people" value={input} onChange={e => setInput(e.target.value)} maxLength={100} placeholder="Search name, email or skill…" className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-sm shadow-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100" />
        {input && <button type="button" onClick={() => setInput('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"><X size={14} /></button>}
      </div>
    </div>

    {query.isPending && <div role="status" aria-label="Loading people" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="h-[168px] animate-pulse rounded-xl border border-slate-200 bg-white/70" />)}</div>}
    {query.isError && <div role="alert" className="rounded-xl bg-red-50 p-5 text-sm text-red-700">{profileError(query.error, 'Unable to load people.')} <button onClick={() => void query.refetch()} className="underline">Retry</button></div>}
    {query.data && !query.data.data.length && <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center"><Users size={28} className="mx-auto mb-4 text-slate-400" /><h2 className="text-lg font-semibold">No people found</h2><p className="mt-2 text-sm text-slate-500">{keyword ? 'Try another name or skill.' : 'Add people to a project from its Members tab.'}</p>{keyword && <button onClick={() => setInput('')} className="mt-4 text-sm font-medium text-teal-700 hover:underline">Clear search</button>}</div>}

    {!!query.data?.data.length && <ul className={`grid min-w-0 gap-4 transition-opacity sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 ${query.isFetching ? 'opacity-60' : ''}`}>
      {query.data.data.map(person => <li key={person.id} className="min-w-0"><PersonCard person={person} onOpen={() => setSelected(person)} /></li>)}
    </ul>}

    {query.data && query.data.meta.totalPages > 1 && <nav aria-label="People pagination" className="flex items-center justify-end gap-3 text-sm text-slate-600">
      <span>Page {query.data.meta.page} of {query.data.meta.totalPages}</span>
      <button type="button" disabled={query.isFetching || page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium hover:bg-slate-50 disabled:opacity-40">Previous</button>
      <button type="button" disabled={query.isFetching || page >= query.data.meta.totalPages} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium hover:bg-slate-50 disabled:opacity-40">Next</button>
    </nav>}
    {selected && <PersonProfile person={selected} onClose={() => setSelected(null)} />}
  </div>
}

function Avatar({ person, size = 'md' }: { person: Person; size?: 'md' | 'lg' }) {
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full font-semibold ${toneFor(person.id)} ${size === 'lg' ? 'h-14 w-14 text-lg' : 'h-10 w-10 text-sm'}`}>{initials(person.fullName)}</span>
}

function SkillChip({ skill, large = false }: { skill: Skill; large?: boolean }) {
  return <span title={`${skill.name}: level ${skill.level} of 5`} className={`inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 text-slate-700 ${large ? 'px-3 py-1.5 text-sm' : 'px-2 py-1 text-xs'}`}>
    {skill.name}
    <span className="sr-only">, level {skill.level} of 5</span>
    <span aria-hidden="true" className="flex gap-0.5">{[1, 2, 3, 4, 5].map(i => <span key={i} className={`h-1.5 w-1.5 rounded-full ${i <= skill.level ? 'bg-teal-600' : 'bg-slate-300'}`} />)}</span>
  </span>
}

function PersonStats({ person, className = '' }: { person: Person; className?: string }) {
  const items = [
    { icon: FolderKanban, label: `${person.projectCount} ${person.projectCount === 1 ? 'project' : 'projects'}`, title: 'Active projects' },
    { icon: ListTodo, label: `${person.openTasks} open`, title: 'Open tasks' },
    { icon: Clock, label: person.availabilityHours === null ? 'Not set' : `${person.availabilityHours}h/wk`, title: 'Weekly capacity' },
  ]
  return <dl className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 ${className}`}>
    {items.map(({ icon: Icon, label, title }) => <div key={title} title={title} className="flex items-center gap-1.5"><dt className="sr-only">{title}</dt><Icon size={14} aria-hidden="true" className="text-slate-400" /><dd>{label}</dd></div>)}
  </dl>
}

function PersonCard({ person, onOpen }: { person: Person; onOpen: () => void }) {
  const skills = byLevel(person.skills)
  return <button type="button" onClick={onOpen} className="group flex h-full w-full flex-col rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600">
    <div className="flex w-full items-center gap-3">
      <Avatar person={person} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-slate-900">{person.fullName}</p>
        <p className="truncate text-xs text-slate-500" title={person.email}>{person.email}</p>
      </div>
      {!person.isActive && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">Suspended</span>}
      <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
    </div>
    <div className="mt-4 flex flex-1 flex-wrap content-start gap-1.5">
      {skills.slice(0, VISIBLE_SKILLS).map(s => <SkillChip key={s.id} skill={s} />)}
      {skills.length > VISIBLE_SKILLS && <span className="self-center px-1 text-xs font-medium text-slate-500">+{skills.length - VISIBLE_SKILLS}</span>}
      {!skills.length && <span className="text-xs italic text-slate-400">No skills added yet</span>}
    </div>
    <PersonStats person={person} className="mt-4 w-full border-t border-slate-100 pt-3" />
  </button>
}

function PersonProfile({ person, onClose }: { person: Person; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null); useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} onCancel={onClose} onClick={e => { if (e.target === ref.current) onClose() }} aria-labelledby="person-profile-title" className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl backdrop:bg-slate-900/40 sm:p-8">
    <header className="flex items-start gap-4">
      <Avatar person={person} size="lg" />
      <div className="min-w-0 flex-1">
        <h2 id="person-profile-title" className="break-words text-xl font-semibold">{person.fullName}</h2>
        <p className="mt-0.5 break-all text-sm text-slate-500">{person.email}</p>
        <p className="mt-1 text-xs text-slate-500">@{person.username}{person.systemRole === 'ADMIN' && ' · System admin'}{!person.isActive && ' · Suspended'}</p>
      </div>
      <button onClick={onClose} aria-label="Close profile" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
    </header>
    <PersonStats person={person} className="mt-5 rounded-lg bg-slate-50 px-4 py-3 text-sm" />
    <section className="mt-6"><h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Experience</h3><p className="mt-2 whitespace-pre-wrap break-words leading-7 text-slate-700">{person.bio || <span className="italic text-slate-400">No introduction added yet.</span>}</p></section>
    <section className="mt-6"><h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Skills <span className="font-normal normal-case text-slate-400">({person.skills.length})</span></h3><div className="flex flex-wrap gap-2">{byLevel(person.skills).map(s => <SkillChip key={s.id} skill={s} large />)}{!person.skills.length && <p className="text-sm italic text-slate-400">No skills added yet.</p>}</div></section>
    <p className="mt-6 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">Weekly capacity is shared across projects, not remaining free time. Skills are self-declared on each profile.</p>
  </dialog>
}
