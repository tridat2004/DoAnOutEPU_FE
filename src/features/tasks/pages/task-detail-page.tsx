import { SchedulePanel } from '../../capacity/capacity-panel'
import { TaskSkillsPanel } from '../../ai/components/task-skills-panel'
import { AssigneeSuggestions } from '../../ai/components/assignee-suggestions'
import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuthStore } from '../../auth/store/auth-store'
import { useProjectDetail } from '../../projects/hooks/use-projects'
import {
  useCreateTaskComment,
  useDeleteTask,
  useProjectMembersForTask,
  useTaskComments,
  useTaskDetail,
  useTaskHistories,
} from '../hooks/use-tasks'
import { stripHtml } from '../comment-html'
import { CommentContent } from '../components/comment-content'
import { TaskCommentEditor } from '../components/task-comment-editor'

export function TaskDetailPage() {
  const { projectId = '', taskId = '' } = useParams()
  const navigate = useNavigate()
  const [commentHtml, setCommentHtml] = useState('')
  const [editorVersion, setEditorVersion] = useState(0) // a new key empties the editor after sending
  const user = useAuthStore((state) => state.user)

  const { data, isLoading, isError } = useTaskDetail(projectId, taskId)
  const { data: projectData } = useProjectDetail(projectId)
  const { data: commentsData } = useTaskComments(projectId, taskId)
  const { data: membersData } = useProjectMembersForTask(projectId)
  const { data: historiesData } = useTaskHistories(projectId, taskId)
  const createCommentMutation = useCreateTaskComment(projectId, taskId)
  const deleteMutation = useDeleteTask(projectId)

  const task = data?.data
  const comments = commentsData?.data || []
  const mentionable = (membersData?.data ?? []).map((m) => m.user).filter((m) => m.id !== user?.id)
  const histories = historiesData?.data || []
  const project = projectData?.data
  const roleCode = project?.myRole?.code.toLowerCase()
  const canDeleteTask = Boolean(
    project?.myPermissions?.includes('task.delete') &&
      (user?.systemRole === 'ADMIN' ||
        roleCode === 'admin' ||
        roleCode === 'manager' ||
        task?.reporter?.id === user?.id),
  )

  async function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!stripHtml(commentHtml).trim()) return

    try {
      const formData = new FormData()
      formData.append('content', commentHtml)

      await createCommentMutation.mutateAsync(formData)
      setCommentHtml('')
      setEditorVersion((version) => version + 1)
    } catch {
      window.alert('Unable to create the comment.')
    }
  }

  async function handleDelete() {
    if (!task || !window.confirm(`Delete ${task.taskCode}? You can restore it from Trash.`)) {
      return
    }

    try {
      await deleteMutation.mutateAsync(task.id)
      navigate(`/projects/${projectId}/list`, { replace: true })
    } catch {
      window.alert('Unable to delete this task.')
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-48 animate-pulse rounded-3xl bg-slate-100" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="h-96 animate-pulse rounded-3xl bg-slate-100" />
          <div className="h-96 animate-pulse rounded-3xl bg-slate-100" />
        </div>
      </div>
    )
  }

  if (isError || !task) {
    return (
      <div className="rounded-3xl bg-red-50 p-6 text-red-600 shadow-sm">
        Unable to load task details.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-r from-slate-900 to-slate-700 p-6 text-white shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
              {task.taskCode}
            </div>
            <h1 className="mt-3 text-3xl font-semibold">{task.title}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300">
              {task.description || 'No description for this task yet.'}
            </p>
          </div>

          <div className="flex gap-3">
            {canDeleteTask && (
              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={deleteMutation.isPending}
                className="inline-flex items-center gap-2 rounded-lg border border-red-300 px-4 py-3 text-sm font-semibold text-red-100 hover:bg-red-500/20 disabled:opacity-50"
              >
                <Trash2 size={16} />
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            )}
            <Link
              to={`/projects/${projectId}/list`}
              className="rounded-2xl border border-white/20 px-4 py-3 text-sm font-semibold text-white"
            >
              Back to list
            </Link>
          </div>
        </div>
      </section>

      <SchedulePanel projectId={projectId} taskId={task.id} /><TaskSkillsPanel projectId={projectId} taskId={taskId} />
      {project?.myPermissions?.includes('task.assign') && <AssigneeSuggestions projectId={projectId} taskId={taskId} assigneeId={task.assignee?.id} />}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">Task details</h2>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InfoCard label="Status" value={task.status?.name || '-'} />
              <InfoCard label="Priority" value={task.priority?.name || '-'} />
              <InfoCard label="Task type" value={task.taskType?.name || '-'} />
              <InfoCard label="Assignee" value={task.assignee?.fullName || 'Unassigned'} />
              <InfoCard
                label="Estimate"
                value={task.estimatedHours ? `${task.estimatedHours}h` : '-'}
              />
              <InfoCard
                label="Due date"
                value={task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '-'}
              />
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">Comments</h2>

            {project?.myPermissions?.includes('task.comment') && <form onSubmit={handleCommentSubmit} className="mt-5 space-y-3">
              <TaskCommentEditor key={editorVersion} value={commentHtml} onChange={setCommentHtml} members={mentionable} />

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={createCommentMutation.isPending || !stripHtml(commentHtml).trim()}
                  className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-medium text-white disabled:opacity-60"
                >
                  {createCommentMutation.isPending ? 'Sending...' : 'Post comment'}
                </button>
              </div>
            </form>}

            <div className="mt-6 space-y-4">
              {comments.length === 0 && (
                <p className="text-sm text-slate-500">No comments yet.</p>
              )}

              {comments.map((comment) => (
                <div
                  key={comment.id}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-slate-900">
                        {comment.author.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {new Date(comment.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <CommentContent html={comment.content} className="mt-3 text-sm leading-6 text-slate-700" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">History</h2>

            <div className="mt-5 space-y-4">
              {histories.length === 0 && (
                <p className="text-sm text-slate-500">No change history yet.</p>
              )}

              {histories.map((history) => (
                <div
                  key={history.id}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
                >
                  <p className="text-sm font-medium text-slate-900">
                    {history.changedBy.fullName}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Changed <span className="font-medium">{history.fieldName}</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {history.oldValue || 'null'} -&gt; {history.newValue || 'null'}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {new Date(history.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">Meta</h2>

            <div className="mt-5 space-y-3 text-sm text-slate-600">
              <p>
                <span className="font-medium text-slate-900">Reporter:</span>{' '}
                {task.reporter?.fullName || '-'}
              </p>
              <p>
                <span className="font-medium text-slate-900">Created at:</span>{' '}
                {new Date(task.createdAt).toLocaleString()}
              </p>
              <p>
                <span className="font-medium text-slate-900">Updated at:</span>{' '}
                {new Date(task.updatedAt).toLocaleString()}
              </p>
              <p>
                <span className="font-medium text-slate-900">Parent task:</span>{' '}
                {task.parentTask?.title || '-'}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-lg font-semibold text-slate-900">{value}</p>
    </div>
  )
}
