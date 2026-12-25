import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  useCreateTask,
  useProjectMembersForTask,
  useTaskPriorities,
  useTaskTypes,
} from '../hooks/use-tasks'
import { FormDialog, FormDialogActions, FormField, FormSelect } from '../../../components/common/form-dialog'
import { profileError } from '../../profile/profile.api'
import { useBoard } from '../../board/hooks/use-board'

const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().optional(),
  taskTypeId: z.string().min(1, 'Task type is required'),
  statusId: z.string().min(1, 'Status is required'),
  priorityId: z.string().min(1, 'Priority is required'),
  assigneeUserId: z.string().optional(),
  estimatedHours: z.string().optional(),
  dueDate: z.string().optional(),
  startDate: z.string().optional(),
})

type FormValues = z.infer<typeof createTaskSchema>

type Props = {
  projectId: string
  onClose: () => void
}

export function CreateTaskModal({ projectId, onClose }: Props) {
  const [serverError, setServerError] = useState('')
  const createTaskMutation = useCreateTask(projectId)

  const { data: typesData } = useTaskTypes()
  const { data: boardData } = useBoard(projectId)
  const { data: prioritiesData } = useTaskPriorities()
  const { data: membersData } = useProjectMembersForTask(projectId)

  const types = useMemo(() => typesData?.data ?? [], [typesData])
  const statuses = useMemo(
    () =>
      boardData?.data.columns.map((column) => ({
        id: column.statusId,
        name: column.name,
      })) ?? [],
    [boardData],
  )
  const priorities = useMemo(() => prioritiesData?.data ?? [], [prioritiesData])
  const members = membersData?.data || []

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: '',
      description: '',
      taskTypeId: '',
      statusId: '',
      priorityId: '',
      assigneeUserId: '',
      estimatedHours: '',
      dueDate: '',
      startDate: '',
    },
  })

  // Fills only what is still empty: the lists reload while the form is open and must not undo a choice.
  useEffect(() => {
    const setDefault = (field: 'taskTypeId' | 'statusId' | 'priorityId', id?: string) => {
      if (id && !getValues(field)) setValue(field, id)
    }
    setDefault('taskTypeId', types[0]?.id)
    setDefault('statusId', statuses[0]?.id)
    setDefault('priorityId', (priorities.find((item) => item.code === 'medium') ?? priorities[0])?.id)
  }, [getValues, priorities, setValue, statuses, types])

  async function onSubmit(values: FormValues) {
    try {
      setServerError('')

      await createTaskMutation.mutateAsync({
        title: values.title.trim(),
        description: values.description?.trim() || '',
        taskTypeId: values.taskTypeId,
        statusId: values.statusId,
        priorityId: values.priorityId,
        assigneeUserId: values.assigneeUserId || undefined,
        estimatedHours: values.estimatedHours ? Number(values.estimatedHours) : undefined,
        dueDate: values.dueDate || undefined,
        startDate: values.startDate || undefined,
      })

      onClose()
    } catch (error: unknown) {
      setServerError(profileError(error, 'Unable to create task. Please try again.'))
    }
  }

  const options = (items: { id: string; name: string }[]) =>
    items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)

  return (
    <FormDialog title="Create task" wide busy={isSubmitting} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <FormField label="Title" autoFocus placeholder="Eg: Build login page" error={errors.title?.message} {...register('title')} />
        <label className="block text-sm font-medium text-slate-700">Description
          <textarea
            {...register('description')}
            rows={4}
            placeholder="Describe the task"
            className="mt-1 block w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal outline-none focus:border-teal-600"
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormSelect label="Status" error={errors.statusId?.message} {...register('statusId')}>{options(statuses)}</FormSelect>
          <FormSelect label="Priority" error={errors.priorityId?.message} {...register('priorityId')}>{options(priorities)}</FormSelect>
          <FormSelect label="Task type" error={errors.taskTypeId?.message} {...register('taskTypeId')}>{options(types)}</FormSelect>
        </div>
        <FormSelect label="Assignee" {...register('assigneeUserId')}>
          <option value="">Unassigned</option>
          {members.map((member) => (
            <option key={member.user.id} value={member.user.id}>{member.user.fullName} - {member.role.name}</option>
          ))}
        </FormSelect>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Start date" type="date" {...register('startDate')} />
          <FormField label="Due date" type="date" {...register('dueDate')} />
          <FormField label="Estimated hours" type="number" min={0} step="any" placeholder="Eg: 8" {...register('estimatedHours')} />
        </div>
        <FormDialogActions busy={isSubmitting} error={serverError} label="Create task" onClose={onClose} />
      </form>
    </FormDialog>
  )
}
