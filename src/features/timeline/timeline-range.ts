import type { TimelineItem } from './api/timeline.api'

export type DateRange = { start: Date; end: Date }

export function safeDate(value?: string | null) {
  if (!value) return null

  const date = new Date(value)

  return Number.isNaN(date.getTime()) ? null : date
}

export function startOfDay(date: Date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)

  return d
}

export function startOfWeek(date: Date) {
  const d = startOfDay(date)
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day

  d.setDate(d.getDate() + diff)

  return d
}

export function addDays(date: Date, days: number) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)

  return d
}

/** The days a task covers. A task with only one of the two dates covers that single day; null means it has no dates. */
export function getItemRange(item: TimelineItem): DateRange | null {
  const start = safeDate(item.startDate) ?? safeDate(item.dueDate)
  const end = safeDate(item.dueDate) ?? start

  if (!start || !end) return null

  // The API falls back to the creation date as start, which can be later than the due date.
  return { start: startOfDay(start), end: startOfDay(end < start ? start : end) }
}

/** Sorts tasks into those the viewed period shows and those it hides, so the page can say what is missing. */
export function splitByPeriod(items: TimelineItem[], period: DateRange) {
  const visible: TimelineItem[] = []
  const earlier: DateRange[] = []
  const later: DateRange[] = []

  for (const item of items) {
    const range = getItemRange(item)

    if (!range) continue
    if (range.end < period.start) earlier.push(range)
    else if (range.start > period.end) later.push(range)
    else visible.push(item)
  }

  return { visible, earlier, later }
}

/** First day of a period that ends with the latest earlier task and reaches back over as many others as fit. */
export function periodStartForEarlier(earlier: DateRange[], periodDays: number) {
  const latestEnd = new Date(Math.max(...earlier.map((range) => range.end.getTime())))
  const firstStart = new Date(Math.min(...earlier.map((range) => range.start.getTime())))
  const furthestBack = startOfWeek(addDays(latestEnd, 7 - periodDays))
  const firstWeek = startOfWeek(firstStart)

  return firstWeek > furthestBack ? firstWeek : furthestBack
}

export function periodStartForLater(later: DateRange[]) {
  return startOfWeek(new Date(Math.min(...later.map((range) => range.start.getTime()))))
}
