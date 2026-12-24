/** A due date ("YYYY-MM-DD") as local midnight. `new Date(value)` would read it as UTC midnight. */
export function parseDueDate(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** Local midnight, `days` days from today. */
export function startOfDay(days = 0): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)
}

/** A task is overdue from the day after its due date, as on the summary page and in the task list. */
export function isOverdue(value: string): boolean {
  return parseDueDate(value) < startOfDay()
}
