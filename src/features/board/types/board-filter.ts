export type BoardFilterState = {
  keyword: string
  assigneeIds: string[]
  noAssignee: boolean
  onlyMine: boolean
  completed: boolean
  notCompleted: boolean
  noDueDate: boolean
  overdue: boolean
  dueTomorrow: boolean
  dueNext7Days: boolean
  dueNext30Days: boolean
}

export const defaultBoardFilterState: BoardFilterState = {
  keyword: '',
  assigneeIds: [],
  noAssignee: false,
  onlyMine: false,
  completed: false,
  notCompleted: false,
  noDueDate: false,
  overdue: false,
  dueTomorrow: false,
  dueNext7Days: false,
  dueNext30Days: false,
}