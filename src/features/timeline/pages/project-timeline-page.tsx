import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  Loader2,
  Maximize2,
  Minimize2,
  Search,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  useTimeline,
  useUpdateTimelineTaskStatus,
} from '../hooks/use-timeline'
import type { TimelineItem, TimelineStatus } from '../api/timeline.api'
import {
  addDays,
  getItemRange,
  periodStartForEarlier,
  periodStartForLater,
  splitByPeriod,
  startOfDay,
  startOfWeek,
} from '../timeline-range'

type ViewMode = 'weeks' | 'months' | 'quarters'

const LEFT_WIDTH = 460

const VIEW_MODE_CONFIG: Record<
  ViewMode,
  {
    days: number
    dayWidth: number
    label: string
  }
> = {
  weeks: {
    days: 35,
    dayWidth: 64,
    label: 'Weeks',
  },
  months: {
    days: 75,
    dayWidth: 40,
    label: 'Months',
  },
  quarters: {
    days: 110,
    dayWidth: 32,
    label: 'Quarters',
  },
}

export function ProjectTimelinePage() {
  const { projectId = '' } = useParams()

  const { data, isLoading, isError } = useTimeline(projectId)
  const updateTaskStatusMutation = useUpdateTimelineTaskStatus(projectId)

  const [viewMode, setViewMode] = useState<ViewMode>('weeks')
  const [searchKeyword, setSearchKeyword] = useState('')
  const [selectedAssigneeId, setSelectedAssigneeId] = useState('')
  const [selectedStatusId, setSelectedStatusId] = useState('')
  const [offsetDays, setOffsetDays] = useState(0)
  const [isExpanded, setIsExpanded] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  const [updatingStatusTaskId, setUpdatingStatusTaskId] = useState<
    string | null
  >(null)

  const [optimisticStatusByTaskId, setOptimisticStatusByTaskId] = useState<
    Record<string, TimelineStatus>
  >({})

  const timeline = data?.data
  const items = timeline?.items || []

  const config = VIEW_MODE_CONFIG[viewMode]
  const dayWidth = config.dayWidth

  useEffect(() => {
    if (isExpanded) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }

    return () => {
      document.body.style.overflow = ''
    }
  }, [isExpanded])

  // Anchor the view on the current week so active work is visible on open; Prev/Next reach older or later tasks.
  const naturalStartDate = useMemo(() => startOfWeek(addDays(new Date(), -7)), [])

  const bounds = useMemo(() => {
    const start = addDays(naturalStartDate, offsetDays)
    const end = addDays(start, config.days - 1)

    return {
      start: startOfDay(start),
      end: startOfDay(end),
    }
  }, [naturalStartDate, offsetDays, config.days])

  const days = useMemo(() => {
    const result: Date[] = []
    let current = new Date(bounds.start)

    while (current <= bounds.end) {
      result.push(new Date(current))
      current = addDays(current, 1)
    }

    return result
  }, [bounds])

  const monthGroups = useMemo(() => {
    const groups: { label: string; width: number }[] = []

    for (const day of days) {
      const label = formatMonthLabel(day)
      const last = groups[groups.length - 1]

      if (!last || last.label !== label) {
        groups.push({
          label,
          width: dayWidth,
        })
      } else {
        last.width += dayWidth
      }
    }

    return groups
  }, [days, dayWidth])

  const assigneeOptions = useMemo(() => {
    const map = new Map<string, { id: string; fullName: string }>()

    for (const item of items) {
      if (item.assignee) {
        map.set(item.assignee.id, {
          id: item.assignee.id,
          fullName: item.assignee.fullName,
        })
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      a.fullName.localeCompare(b.fullName),
    )
  }, [items])

  const statusOptions = useMemo<TimelineStatus[]>(() => {
    // Ưu tiên lấy đủ 4 status từ backend: timeline.statuses
    if (timeline?.statuses?.length) {
      return [...timeline.statuses].sort((a, b) => {
        const posA = a.position ?? 999
        const posB = b.position ?? 999

        if (posA !== posB) return posA - posB

        return a.name.localeCompare(b.name)
      })
    }

    // Fallback nếu backend chưa trả statuses
    const map = new Map<string, TimelineStatus>()

    for (const item of items) {
      if (item.status?.id) {
        map.set(item.status.id, item.status)
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    )
  }, [timeline?.statuses, items])

  const filteredItems = useMemo(() => {
    const keyword = searchKeyword.trim().toLowerCase()

    return items.filter((item) => {
      const currentStatus =
        optimisticStatusByTaskId[item.id] || item.status || null

      const matchKeyword =
        !keyword ||
        item.taskCode.toLowerCase().includes(keyword) ||
        item.title.toLowerCase().includes(keyword) ||
        item.assignee?.fullName.toLowerCase().includes(keyword)

      const matchAssignee =
        !selectedAssigneeId || item.assignee?.id === selectedAssigneeId

      const matchStatus =
        !selectedStatusId || currentStatus?.id === selectedStatusId

      return matchKeyword && matchAssignee && matchStatus
    })
  }, [
    items,
    searchKeyword,
    selectedAssigneeId,
    selectedStatusId,
    optimisticStatusByTaskId,
  ])

  const {
    visible: visibleItems,
    earlier,
    later,
  } = useMemo(() => splitByPeriod(filteredItems, bounds), [filteredItems, bounds])

  const todayIndex = useMemo(() => {
    const today = startOfDay(new Date())

    return days.findIndex(
      (day) => startOfDay(day).getTime() === today.getTime(),
    )
  }, [days])

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-24 animate-pulse rounded-3xl bg-slate-100" />
        <div className="h-[620px] animate-pulse rounded-3xl bg-slate-100" />
      </div>
    )
  }

  if (isError || !timeline) {
    return (
      <div className="rounded-3xl bg-red-50 p-6 text-red-600 shadow-sm">
        Unable to load the timeline.
      </div>
    )
  }

  function toggleExpanded() {
    setIsExpanded((prev) => !prev)
  }

  function handlePrevious() {
    const step =
      viewMode === 'weeks' ? -14 : viewMode === 'months' ? -30 : -45

    setOffsetDays((prev) => prev + step)
  }

  function handleNext() {
    const step =
      viewMode === 'weeks' ? 14 : viewMode === 'months' ? 30 : 45

    setOffsetDays((prev) => prev + step)
  }

  function handleToday() {
    const todayStart = startOfWeek(addDays(new Date(), -7))
    const diff = dayDiff(naturalStartDate, todayStart)

    setOffsetDays(diff)
  }

  function showPeriodFrom(start: Date) {
    setOffsetDays(dayDiff(naturalStartDate, start))
    scrollRef.current?.scrollTo({ left: 0, top: 0 })
  }

  function handleChangeViewMode(mode: ViewMode) {
    setViewMode(mode)
  }

  async function handleUpdateTaskStatus(item: TimelineItem, statusId: string) {
    if (!statusId) return

    const currentStatus =
      optimisticStatusByTaskId[item.id] || item.status || null

    if (currentStatus?.id === statusId) return

    // DONE rồi thì không cho sửa nữa
    if (isDoneStatus(currentStatus)) return

    const nextStatus = statusOptions.find((status) => status.id === statusId)
    if (!nextStatus) return

    const previousStatus = currentStatus

    setOptimisticStatusByTaskId((prev) => ({
      ...prev,
      [item.id]: nextStatus,
    }))

    setUpdatingStatusTaskId(item.id)

    try {
      await updateTaskStatusMutation.mutateAsync({
        taskId: item.id,
        statusId,
      })
    } catch {
      setOptimisticStatusByTaskId((prev) => {
        const next = { ...prev }

        if (previousStatus) {
          next[item.id] = previousStatus
        } else {
          delete next[item.id]
        }

        return next
      })
    } finally {
      setUpdatingStatusTaskId(null)
    }
  }

  const totalTimelineWidth = days.length * dayWidth
  const bodyHeight = `max(${visibleItems.length * 56}px, ${isExpanded ? "calc(100dvh - 234px)" : "480px"})`

  return (
    <div
      className={`min-w-0 ${
        isExpanded
          ? 'fixed inset-0 z-[9999] h-[100dvh] w-full overflow-hidden p-0'
          : 'space-y-6'
      }`}
    >
      <div
        className={`flex flex-col overflow-hidden border border-slate-200 bg-white shadow-sm ${
          isExpanded ? 'h-full rounded-none border-0' : 'rounded-2xl'
        }`}
      >
        {/* Toolbar */}
        <div className="shrink-0 border-b border-slate-200 bg-white px-5 py-3">
          <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-center 2xl:justify-between">
            <div className="flex flex-wrap items-center gap-3 2xl:flex-nowrap">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  value={searchKeyword}
                  onChange={(event) => setSearchKeyword(event.target.value)}
                  placeholder="Search timeline"
                  className="h-10 w-[200px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="relative">
                <Users
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <select
                  value={selectedAssigneeId}
                  onChange={(event) =>
                    setSelectedAssigneeId(event.target.value)
                  }
                  className="filter-select h-10 min-w-[150px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm font-medium text-slate-700 outline-none focus:border-blue-500"
                >
                  <option value="">All assignees</option>

                  {assigneeOptions.map((assignee) => (
                    <option key={assignee.id} value={assignee.id}>
                      {assignee.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative">
                <Filter
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <select
                  value={selectedStatusId}
                  onChange={(event) => setSelectedStatusId(event.target.value)}
                  className="filter-select h-10 min-w-[150px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm font-medium text-slate-700 outline-none focus:border-blue-500"
                >
                  <option value="">All statuses</option>

                  {statusOptions.map((status) => (
                    <option key={status.id} value={status.id}>
                      {status.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 2xl:flex-nowrap">
              <button
                type="button"
                onClick={handlePrevious}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              >
                <ChevronLeft size={16} />
              </button>

              <button
                type="button"
                onClick={handleToday}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <CalendarDays size={16} />
                Today
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              >
                <ChevronRight size={16} />
              </button>

              <div className="ml-2 inline-flex rounded-xl border border-slate-300 bg-white p-1">
                {(['weeks', 'months', 'quarters'] as ViewMode[]).map(
                  (mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => handleChangeViewMode(mode)}
                      className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                        viewMode === mode
                          ? 'bg-slate-950 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {VIEW_MODE_CONFIG[mode].label}
                    </button>
                  ),
                )}
              </div>

              <button
                type="button"
                onClick={toggleExpanded}
                className="ml-1 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                title={isExpanded ? 'Collapse' : 'Expand'}
                aria-label={isExpanded ? 'Collapse timeline' : 'Expand timeline'}
              >
                {isExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
            </div>
          </div>
        </div>

        {(earlier.length > 0 || later.length > 0) && (
          <div
            role="status"
            className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2 border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-sm text-amber-900"
          >
            {earlier.length > 0 && (
              <HiddenTasksNote
                text={`${countTasks(earlier.length)} before this period`}
                action="Show earlier"
                onClick={() => showPeriodFrom(periodStartForEarlier(earlier, config.days))}
              />
            )}

            {later.length > 0 && (
              <HiddenTasksNote
                text={`${countTasks(later.length)} after this period`}
                action="Show later"
                onClick={() => showPeriodFrom(periodStartForLater(later))}
              />
            )}
          </div>
        )}

        {/* Timeline */}
        <div
          ref={scrollRef}
          className={`overflow-auto bg-white ${isExpanded ? 'min-h-0 flex-1' : ''}`}
          style={{
            height: isExpanded ? undefined : 'clamp(360px, calc(100dvh - 310px), 660px)',
          }}
        >
          <div
            className="relative min-w-fit"
            style={{
              width: LEFT_WIDTH + totalTimelineWidth,
            }}
          >
            {/* Header timeline */}
            <div className="sticky top-0 z-[90] flex border-b border-slate-200 bg-white">
              <div
                className="sticky left-0 z-[80] border-r border-slate-200 bg-white shadow-[4px_0_8px_rgba(15,23,42,0.04)]"
                style={{ width: LEFT_WIDTH }}
              >
                <div className="flex h-[80px] items-end px-5 pb-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Work
                    </p>

                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {visibleItems.length === filteredItems.length
                        ? countTasks(visibleItems.length)
                        : `${visibleItems.length} of ${countTasks(filteredItems.length)}`}
                    </p>
                  </div>
                </div>
              </div>

              <div style={{ width: totalTimelineWidth }}>
                <div className="flex h-8 border-b border-slate-200 bg-slate-50">
                  {monthGroups.map((group, index) => (
                    <div
                      key={`${group.label}-${index}`}
                      className="flex items-center border-r border-slate-200 px-3 text-xs font-bold text-slate-600"
                      style={{ width: group.width }}
                    >
                      {group.label}
                    </div>
                  ))}
                </div>

                <div className="flex h-12 bg-white">
                  {days.map((day) => {
                    const isToday = isSameDay(day, new Date())

                    return (
                      <div
                        key={day.toISOString()}
                        className={`flex flex-col items-center justify-center border-r border-slate-100 text-[11px] ${
                          isWeekend(day)
                            ? 'bg-slate-50 text-slate-400'
                            : 'text-slate-500'
                        }`}
                        style={{ width: dayWidth }}
                      >
                        <span
                          className={`font-semibold ${
                            isToday ? 'text-blue-600' : ''
                          }`}
                        >
                          {formatShortWeekday(day)}
                        </span>

                        <span
                          className={`mt-0.5 flex h-5 min-w-5 items-center justify-center rounded-md px-1 ${
                            isToday
                              ? 'bg-blue-600 font-bold text-white'
                              : 'text-slate-400'
                          }`}
                        >
                          {day.getDate()}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Body */}
            <div
              className="relative"
              style={{
                minHeight: bodyHeight,
              }}
            >
              {/* Mask che timeline khi kéo ngang chui vào vùng Work */}
              <div
                className="pointer-events-none sticky left-0 z-[60] border-r border-slate-200 bg-white shadow-[4px_0_8px_rgba(15,23,42,0.04)]"
                style={{ width: LEFT_WIDTH, height: bodyHeight, marginBottom: `calc(-1 * ${bodyHeight})` }}
              />

              {todayIndex >= 0 && (
                <div
                  className="pointer-events-none absolute inset-y-0 z-10"
                  style={{
                    left: LEFT_WIDTH + todayIndex * dayWidth + dayWidth / 2,
                  }}
                >
                  <div className="h-full w-[2px] bg-blue-500" />
                </div>
              )}

              {visibleItems.length === 0 ? (
                <div className="flex">
                  <div
                    className="sticky left-0 z-[70] border-r border-slate-200 bg-white shadow-[4px_0_8px_rgba(15,23,42,0.04)]"
                    style={{ width: LEFT_WIDTH }}
                  />

                  <div
                    className="flex h-[220px] items-center text-sm text-slate-500"
                    style={{ width: totalTimelineWidth }}
                  >
                    <p className="sticky" style={{ left: LEFT_WIDTH + 24 }}>
                      {items.length === 0
                        ? 'This project has no tasks yet.'
                        : filteredItems.length === 0
                          ? 'No tasks match your search or filters.'
                          : 'No tasks scheduled in this period.'}
                    </p>
                  </div>
                </div>
              ) : (
                visibleItems.map((item) => {
                  const optimisticStatus = optimisticStatusByTaskId[item.id]

                  const displayItem: TimelineItem = optimisticStatus
                    ? {
                        ...item,
                        status: optimisticStatus,
                      }
                    : item

                  return (
                    <TimelineRow
                      key={item.id}
                      item={displayItem}
                      days={days}
                      boundsStart={bounds.start}
                      boundsEnd={bounds.end}
                      dayWidth={dayWidth}
                      statusOptions={statusOptions}
                      isUpdatingStatus={updatingStatusTaskId === item.id}
                      onChangeStatus={(statusId) =>
                        void handleUpdateTaskStatus(item, statusId)
                      }
                    />
                  )
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function countTasks(count: number) {
  return `${count} ${count === 1 ? 'task' : 'tasks'}`
}

function HiddenTasksNote({
  text,
  action,
  onClick,
}: {
  text: string
  action: string
  onClick: () => void
}) {
  return (
    <span className="inline-flex items-center gap-2">
      {text}
      <button
        type="button"
        onClick={onClick}
        className="rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
      >
        {action}
      </button>
    </span>
  )
}

function TimelineRow({
  item,
  days,
  boundsStart,
  boundsEnd,
  dayWidth,
  statusOptions,
  isUpdatingStatus,
  onChangeStatus,
}: {
  item: TimelineItem
  days: Date[]
  boundsStart: Date
  boundsEnd: Date
  dayWidth: number
  statusOptions: TimelineStatus[]
  isUpdatingStatus: boolean
  onChangeStatus: (statusId: string) => void
}) {
  const bar = getTimelineBar(item, boundsStart, boundsEnd)
  const isDone = isDoneStatus(item.status)

  return (
    <div
      className={`flex border-b border-slate-100 ${
        isDone ? 'bg-slate-50/70' : ''
      }`}
    >
      {/* Left task list */}
      <div
        className="sticky left-0 z-[70] border-r border-slate-200 bg-white shadow-[4px_0_8px_rgba(15,23,42,0.04)]"
        style={{ width: LEFT_WIDTH }}
      >
        <div className="flex h-[56px] items-center gap-3 px-5">
          <input
            type="checkbox"
            checked={isDone}
            disabled
            readOnly
            className="h-4 w-4 rounded border-slate-300 text-blue-600 disabled:cursor-not-allowed"
          />

          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span
              className={`text-sm ${
                isDone ? 'text-slate-300' : 'text-violet-500'
              }`}
            >
              ⚡
            </span>

            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`shrink-0 text-sm font-semibold ${
                    isDone
                      ? 'text-slate-400 line-through'
                      : 'text-slate-500'
                  }`}
                >
                  {item.taskCode}
                </span>

                <span
                  className={`truncate text-sm font-semibold ${
                    isDone
                      ? 'text-slate-400 line-through'
                      : 'text-slate-900'
                  }`}
                >
                  {item.title}
                </span>
              </div>
            </div>
          </div>

          {statusOptions.length > 0 ? (
            <div className="relative shrink-0">
              <select
                value={item.status?.id || ''}
                disabled={isDone || isUpdatingStatus}
                onChange={(event) => onChangeStatus(event.target.value)}
                className={`h-7 max-w-[150px] appearance-none rounded pl-2 pr-7 text-[10px] font-bold uppercase outline-none transition disabled:cursor-not-allowed ${
                  isDone
                    ? 'bg-slate-100 text-slate-400 line-through'
                    : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                }`}
                title={
                  isDone
                    ? 'Completed tasks cannot be edited'
                    : 'Change task status'
                }
              >
                {!item.status && <option value="">No status</option>}

                {statusOptions.map((status) => (
                  <option key={status.id} value={status.id}>
                    {status.name}
                  </option>
                ))}
              </select>

              {isUpdatingStatus ? (
                <Loader2
                  size={12}
                  className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 animate-spin text-emerald-700"
                />
              ) : (
                <span
                  className={`pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] ${
                    isDone ? 'text-slate-400' : 'text-emerald-700'
                  }`}
                >
                  ▾
                </span>
              )}
            </div>
          ) : (
            <span className="shrink-0 rounded bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase text-slate-500">
              No status
            </span>
          )}
        </div>
      </div>

      {/* Right timeline row */}
      <div
        className="relative h-[56px] overflow-hidden"
        style={{
          width: days.length * dayWidth,
        }}
      >
        <div
          className="absolute inset-0 grid"
          style={{
            gridTemplateColumns: `repeat(${days.length}, ${dayWidth}px)`,
          }}
        >
          {days.map((day) => (
            <div
              key={`${item.id}-${day.toISOString()}`}
              className={`border-r border-slate-100 ${
                isWeekend(day) ? 'bg-slate-50/80' : 'bg-white'
              }`}
            />
          ))}
        </div>

        {bar && (
          <div
            className={`absolute top-1/2 z-10 h-8 -translate-y-1/2 rounded-lg px-3 shadow-sm ${
              isDone ? 'opacity-60' : ''
            }`}
            style={{
              left: bar.left * dayWidth + 4,
              width: Math.max(bar.width * dayWidth - 8, 48),
              backgroundColor: getBarColor(item),
            }}
            title={`${item.taskCode} - ${item.title}`}
          >
            <div className="flex h-full min-w-0 items-center gap-2">
              <span
                className={`truncate text-xs font-bold text-white ${
                  isDone ? 'line-through' : ''
                }`}
              >
                {item.taskCode}
              </span>

              {item.assignee?.avatarUrl ? (
                <img
                  src={item.assignee.avatarUrl}
                  alt={item.assignee.fullName}
                  className="ml-auto h-5 w-5 shrink-0 rounded-full object-cover ring-2 ring-white/60"
                />
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function getTimelineBar(
  item: TimelineItem,
  boundsStart: Date,
  boundsEnd: Date,
) {
  const range = getItemRange(item)

  if (!range) return null

  const { start: realStart, end: realEnd } = range

  const clampedStart = realStart < boundsStart ? boundsStart : realStart
  const clampedEnd = realEnd > boundsEnd ? boundsEnd : realEnd

  if (clampedEnd < boundsStart || clampedStart > boundsEnd) {
    return null
  }

  const left = Math.max(dayDiff(boundsStart, clampedStart), 0)
  const width = Math.max(dayDiff(clampedStart, clampedEnd) + 1, 1)

  return {
    left,
    width,
  }
}

function getBarColor(item: TimelineItem) {
  if (item.status?.color && item.status.color.startsWith('#')) {
    return item.status.color
  }

  const code = item.status?.code?.toLowerCase() || ''

  if (code.includes('done') || code.includes('complete')) {
    return '#22c55e'
  }

  if (code.includes('progress') || code.includes('doing')) {
    return '#2563eb'
  }

  if (code.includes('review')) {
    return '#9333ea'
  }

  return '#0f172a'
}

function isDoneStatus(status?: TimelineStatus | null) {
  if (!status) return false

  const code = String(status.code || '').toLowerCase()
  const name = String(status.name || '').toLowerCase()

  return (
    code === 'done' ||
    code === 'complete' ||
    code === 'completed' ||
    code === 'closed' ||
    name === 'done' ||
    name === 'complete' ||
    name === 'completed' ||
    name.includes('hoàn thành')
  )
}

function dayDiff(from: Date, to: Date) {
  const ms = startOfDay(to).getTime() - startOfDay(from).getTime()

  return Math.floor(ms / (1000 * 60 * 60 * 24))
}

function isWeekend(date: Date) {
  const day = date.getDay()

  return day === 0 || day === 6
}

function isSameDay(a: Date, b: Date) {
  return startOfDay(a).getTime() === startOfDay(b).getTime()
}

function formatMonthLabel(date: Date) {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  })
}

function formatShortWeekday(date: Date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
  })
}