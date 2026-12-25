import { useEffect, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, GitMerge, Loader2, Pencil, Search, Trash2, X } from 'lucide-react'
import { Pagination } from '../../../components/common/pagination'
import { SKILL_CATEGORIES, profileApi, profileError, type AdminSkill, type SkillStatus } from '../../profile/profile.api'

const PAGE_SIZE = 20

type Tab = SkillStatus | 'all'
const TABS: { value: Tab; label: string }[] = [{ value: 'pending', label: 'Pending review' }, { value: 'approved', label: 'Approved' }, { value: 'all', label: 'All' }]

/** Admin-only: review skills users added from CV imports, then approve, rename, merge into an existing skill, or delete. */
export function SkillCatalogPage() {
  const client = useQueryClient()
  const [tab, setTab] = useState<Tab>('pending')
  const [input, setInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')

  useEffect(() => {
    if (input.trim() === keyword) return
    const timer = setTimeout(() => { setKeyword(input.trim()); setPage(1) }, 300)
    return () => clearTimeout(timer)
  }, [input, keyword])

  const skills = useQuery({
    queryKey: ['admin-skills', tab, keyword, page],
    queryFn: async () => {
      const load = (target: number) => profileApi.adminSkills({ status: tab, keyword, page: target, limit: PAGE_SIZE })
      const result = await load(page)
      // Approving, merging or deleting can empty the last page; show the one before it instead.
      return !result.data.length && result.meta.total ? load(result.meta.totalPages) : result
    },
    placeholderData: keepPreviousData,
  })
  const meta = skills.data?.meta
  // Only the total is needed for the badge.
  const pendingCount = useQuery({ queryKey: ['admin-skills', 'pending-count'], queryFn: async () => (await profileApi.adminSkills({ status: 'pending', page: 1, limit: 1 })).meta.total })
  const catalog = useQuery({ queryKey: ['skill-catalog'], queryFn: profileApi.catalog, staleTime: 60000 })

  const refresh = async () => { setError(''); await Promise.all([client.invalidateQueries({ queryKey: ['admin-skills'] }), client.invalidateQueries({ queryKey: ['skill-catalog'] })]) }
  const fail = (e: unknown) => setError(profileError(e, 'Unable to update the skill.'))
  const update = useMutation({ mutationFn: ({ id, patch }: { id: string; patch: Parameters<typeof profileApi.updateSkill>[1] }) => profileApi.updateSkill(id, patch), onSuccess: refresh, onError: fail })
  const merge = useMutation({ mutationFn: ({ id, targetId }: { id: string; targetId: string }) => profileApi.mergeSkill(id, targetId), onSuccess: refresh, onError: fail })
  const remove = useMutation({ mutationFn: (id: string) => profileApi.deleteSkill(id), onSuccess: refresh, onError: fail })
  const busy = update.isPending || merge.isPending || remove.isPending

  return <div className="mx-auto max-w-5xl space-y-5 p-1">
    <header>
      <h1 className="text-xl font-semibold text-slate-900">Skill catalog</h1>
      <p className="mt-1 text-sm text-slate-500">Skills users add from CV imports wait here. Approve good ones, fix names, or merge duplicates into an existing skill (people and tasks move over).</p>
    </header>

    <div className="flex flex-wrap items-center justify-between gap-3">
      <div role="tablist" className="flex gap-1 rounded-lg bg-slate-100 p-1">
        {TABS.map(t => <button key={t.value} role="tab" aria-selected={tab === t.value} onClick={() => { setTab(t.value); setPage(1) }} className={`rounded-md px-3 py-1.5 text-sm font-medium ${tab === t.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
          {t.label}{t.value === 'pending' && !!pendingCount.data && <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] text-amber-800">{pendingCount.data}</span>}
        </button>)}
      </div>
      <label className="relative">
        <Search size={15} className="pointer-events-none absolute left-3 top-2.5 text-slate-400" />
        <input value={input} maxLength={100} onChange={e => setInput(e.target.value)} placeholder="Search skills…" aria-label="Search skills" className="h-9 w-56 rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-blue-500" />
      </label>
    </div>

    {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

    {skills.isPending ? <p className="flex items-center gap-2 py-10 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" />Loading skills…</p>
      : skills.isError ? <p role="alert" className="py-10 text-sm text-red-600">Unable to load skills.</p>
      : !skills.data.data.length ? <p className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">{tab === 'pending' ? 'Nothing is waiting for review.' : 'No skills found.'}</p>
      : <ul className={`divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white ${skills.isPlaceholderData ? 'opacity-70' : ''}`}>
          {skills.data.data.map(skill => <SkillRow key={skill.id} skill={skill} busy={busy}
            targets={(catalog.data ?? []).filter(c => c.id !== skill.id && c.status !== 'pending')}
            onApprove={() => update.mutate({ id: skill.id, patch: { status: 'approved' } })}
            onSave={patch => update.mutate({ id: skill.id, patch })}
            onMerge={targetId => merge.mutate({ id: skill.id, targetId })}
            onDelete={() => { if (window.confirm(`Delete "${skill.name}"?`)) remove.mutate(skill.id) }} />)}
        </ul>}

    {!!meta?.total && <Pagination label="Skills pagination" noun="skill" page={meta.page} total={meta.total} totalPages={meta.totalPages} busy={skills.isFetching} onPage={setPage} />}
  </div>
}

function SkillRow({ skill, busy, targets, onApprove, onSave, onMerge, onDelete }: {
  skill: AdminSkill; busy: boolean; targets: { id: string; name: string }[]
  onApprove: () => void; onSave: (patch: { name?: string; category?: string }) => void; onMerge: (targetId: string) => void; onDelete: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(skill.name)
  const [merging, setMerging] = useState(false)
  const [target, setTarget] = useState('')
  const used = skill.userCount + skill.taskCount > 0
  const mergeInto = targets.find(t => t.id === target)

  return <li className="space-y-2 px-4 py-3">
    <div className="flex flex-wrap items-center gap-3">
      <div className="min-w-0 flex-1">
        {editing
          ? <form className="flex items-center gap-2" onSubmit={e => { e.preventDefault(); if (name.trim() && name.trim() !== skill.name) onSave({ name: name.trim() }); setEditing(false) }}>
              <input autoFocus value={name} maxLength={60} onChange={e => setName(e.target.value)} aria-label="Skill name" className="h-8 w-56 rounded-md border border-slate-300 px-2 text-sm outline-none focus:border-blue-500" />
              <button type="submit" aria-label="Save name" className="rounded p-1.5 text-emerald-600 hover:bg-emerald-50"><Check size={15} /></button>
              <button type="button" aria-label="Cancel rename" onClick={() => { setName(skill.name); setEditing(false) }} className="rounded p-1.5 text-slate-400 hover:bg-slate-100"><X size={15} /></button>
            </form>
          : <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-slate-900">{skill.name}</span>
              {skill.status === 'pending' && <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">Pending</span>}
              <button type="button" aria-label={`Rename ${skill.name}`} onClick={() => setEditing(true)} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"><Pencil size={13} /></button>
            </div>}
        <p className="mt-0.5 text-xs text-slate-500">
          {skill.userCount} {skill.userCount === 1 ? 'person' : 'people'} · {skill.taskCount} {skill.taskCount === 1 ? 'task' : 'tasks'}
          {skill.createdByName && <> · added by {skill.createdByName}</>}
          {' '}· {new Date(skill.createdAt).toLocaleDateString()}
        </p>
      </div>
      <select aria-label={`Category for ${skill.name}`} value={skill.category} disabled={busy} onChange={e => onSave({ category: e.target.value })} className="select-sm h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700">
        {SKILL_CATEGORIES.map(c => <option key={c}>{c}</option>)}
      </select>
      <div className="flex items-center gap-1.5">
        {skill.status === 'pending' && <button type="button" disabled={busy} onClick={onApprove} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"><Check size={13} />Approve</button>}
        <button type="button" disabled={busy} onClick={() => setMerging(m => !m)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"><GitMerge size={13} />Merge…</button>
        <button type="button" disabled={busy || used} title={used ? 'In use: merge it instead' : 'Delete'} aria-label={`Delete ${skill.name}`} onClick={onDelete} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"><Trash2 size={15} /></button>
      </div>
    </div>
    {merging && <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-3">
      <span className="text-xs text-slate-600">Move everything from <b>{skill.name}</b> into</span>
      <select aria-label="Merge target" value={target} onChange={e => setTarget(e.target.value)} className="select-sm h-8 min-w-48 rounded-md border border-slate-300 bg-white px-2 text-sm">
        <option value="">Choose a skill…</option>
        {targets.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
      <button type="button" disabled={!target || busy} onClick={() => { if (window.confirm(`Merge "${skill.name}" into "${mergeInto?.name}"? This cannot be undone.`)) onMerge(target) }} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">Merge</button>
    </div>}
  </li>
}
