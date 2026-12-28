import { X, Search, ChevronDown } from 'lucide-react'
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { defaultBoardFilterState, type BoardFilterState } from '../types/board-filter'
import { LabelChip } from '../../labels/label-chip'
import type { Label } from '../../labels/labels.api'

type MemberOption = {
  id: string
  fullName: string
  avatarUrl?: string | null
}

type Props = {
  open: boolean
  value: BoardFilterState
  members: MemberOption[]
  labels: Label[]
  onChange: (next: BoardFilterState) => void
  onClose: () => void
  currentUserId?: string
}

export function BoardFilterPanel({
  open,
  value,
  members,
  labels,
  onChange,
  onClose,
  currentUserId,
}: Props) {
  const [openMemberList, setOpenMemberList] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!open) return
    function fitPanel() {
      const panel = panelRef.current
      if (!panel) return
      const bounds = panel.getBoundingClientRect()
      panel.style.maxHeight = `${Math.max(0, window.innerHeight - bounds.top - 16)}px`
      panel.style.maxWidth = `${Math.max(0, document.documentElement.clientWidth - bounds.left - 32)}px`
    }
    fitPanel()
    window.addEventListener('resize', fitPanel)
    window.addEventListener('scroll', fitPanel, true)
    return () => {
      window.removeEventListener('resize', fitPanel)
      window.removeEventListener('scroll', fitPanel, true)
    }
  }, [open])

  const selectedMemberNames = useMemo(() => {
    if (value.assigneeIds.length === 0) return 'Select members'

    const names = members
      .filter((member) => value.assigneeIds.includes(member.id))
      .map((member) => member.fullName)

    if (names.length <= 2) return names.join(', ')
    return `${names.slice(0, 2).join(', ')} +${names.length - 2}`
  }, [members, value.assigneeIds])

  if (!open) return null

  function update<K extends keyof BoardFilterState>(
    key: K,
    nextValue: BoardFilterState[K],
  ) {
    onChange({
      ...value,
      [key]: nextValue,
    })
  }

  function toggleAssignee(memberId: string) {
    const exists = value.assigneeIds.includes(memberId)

    onChange({
      ...value,
      assigneeIds: exists
        ? value.assigneeIds.filter((id) => id !== memberId)
        : [...value.assigneeIds, memberId],
    })
  }

  function clearAll() {
    onChange(defaultBoardFilterState)
  }

  return (
    <div ref={panelRef} className="absolute left-0 top-12 z-50 flex flex-col w-[min(380px,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white shadow-2xl">
      <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-4">
        <div className="w-8" />
        <h3 className="text-sm font-semibold text-slate-700">Filter</h3>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
        >
          <X size={18} />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Keyword
          </label>

          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={value.keyword}
              onChange={(e) => update('keyword', e.target.value)}
              placeholder="Enter keyword..."
              className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-blue-400"
            />
          </div>

          <p className="mt-2 text-xs text-slate-500">
            Search by task code, title, or description.
          </p>
        </div>

        <div className="mt-6">
          <p className="mb-3 text-sm font-semibold text-slate-700">Members</p>

          <div className="space-y-3">
            <FilterCheckbox
              checked={value.noAssignee}
              label="Unassigned"
              onChange={() => update('noAssignee', !value.noAssignee)}
            />

            <FilterCheckbox
              checked={value.onlyMine}
              label="Assigned to me"
              onChange={() => update('onlyMine', !value.onlyMine)}
            />

            <div className="rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setOpenMemberList((prev) => !prev)}
                className="flex w-full items-center justify-between px-3 py-3 text-left text-sm text-slate-700"
              >
                <span className="truncate">{selectedMemberNames}</span>
                <ChevronDown
                  size={16}
                  strokeWidth={1.75}
                  className={`ml-3 shrink-0 text-slate-500 transition ${openMemberList ? 'rotate-180' : ''}`}
                />
              </button>

              {openMemberList && (
                <div className="max-h-56 space-y-2 overflow-y-auto border-t border-slate-200 px-3 py-3">
                  {members.length === 0 && (
                    <p className="text-sm text-slate-500">No members yet</p>
                  )}

                  {members.map((member) => (
                    <label
                      key={member.id}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={value.assigneeIds.includes(member.id)}
                        onChange={() => toggleAssignee(member.id)}
                        className="h-4 w-4 rounded border-slate-300"
                      />

                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                        {member.fullName.charAt(0).toUpperCase()}
                      </div>

                      <span className="text-sm text-slate-700">
                        {member.fullName}
                        {currentUserId === member.id ? ' (Me)' : ''}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {labels.length > 0 && <div className="mt-6">
          <p className="mb-3 text-sm font-semibold text-slate-700">Labels</p>
          <div className="max-h-48 space-y-3 overflow-y-auto">{labels.map((label) => <FilterCheckbox
            key={label.id}
            checked={value.labelIds.includes(label.id)}
            label={<LabelChip label={label} />}
            onChange={() => update('labelIds', value.labelIds.includes(label.id) ? value.labelIds.filter((id) => id !== label.id) : [...value.labelIds, label.id])}
          />)}</div>
        </div>}

        <div className="mt-6">
          <p className="mb-3 text-sm font-semibold text-slate-700">Card status</p>

          <div className="space-y-3">
            <FilterCheckbox
              checked={value.completed}
              label="Completed"
              onChange={() => update('completed', !value.completed)}
            />

            <FilterCheckbox
              checked={value.notCompleted}
              label="Not completed"
              onChange={() => update('notCompleted', !value.notCompleted)}
            />
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-3 text-sm font-semibold text-slate-700">Due date</p>

          <div className="space-y-3">
            <FilterCheckbox
              checked={value.noDueDate}
              label="No due date"
              onChange={() => update('noDueDate', !value.noDueDate)}
            />

            <FilterCheckbox
              checked={value.overdue}
              label="Overdue"
              onChange={() => update('overdue', !value.overdue)}
            />

            <FilterCheckbox
              checked={value.dueTomorrow}
              label="Due tomorrow"
              onChange={() => update('dueTomorrow', !value.dueTomorrow)}
            />

            <FilterCheckbox
              checked={value.dueNext7Days}
              label="Due next week"
              onChange={() => update('dueNext7Days', !value.dueNext7Days)}
            />

            <FilterCheckbox
              checked={value.dueNext30Days}
              label="Due next month"
              onChange={() => update('dueNext30Days', !value.dueNext30Days)}
            />
          </div>
        </div>
      </div>

      <div className="shrink-0 border-t border-slate-200 px-4 py-3">
        <button
          type="button"
          onClick={clearAll}
          className="w-full rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
        >
          Clear filters
        </button>
      </div>
    </div>
  )
}

function FilterCheckbox({
  checked,
  label,
  onChange,
}: {
  checked: boolean
  label: ReactNode
  onChange: () => void
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-lg hover:bg-slate-50">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 rounded border-slate-300"
      />
      <span className="min-w-0 text-sm text-slate-700">{label}</span>
    </label>
  )
}