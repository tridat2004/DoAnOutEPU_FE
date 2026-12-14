import { SchedulePanel } from '../../capacity/capacity-panel'
import { TaskSkillsPanel } from '../../ai/components/task-skills-panel'
import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type ChangeEvent,
    type ReactNode,
} from 'react'
import { AssigneeSuggestions } from '../../ai/components/assignee-suggestions'
import DOMPurify from 'dompurify'
import {
    AlignLeft,
    CalendarDays,
    Loader2,
    MessageSquare,
    Paperclip,
    Plus,
    Trash2,
    UserPlus,
    X,
} from 'lucide-react'
import {
    useAddTaskCommentReaction,
    useCreateTaskAttachments,
    useCreateTaskComment,
    useDeleteTask,
    useDeleteTaskAttachment,
    useDeleteTaskComment,
    useProjectMembersForTask,
    useRemoveTaskCommentReaction,
    useTaskAttachments,
    useTaskComments,
    useTaskDetail,
    useTaskHistories,
    useUpdateTask,
    useUpdateTaskComment,
} from '../../tasks/hooks/use-tasks'
import { TaskCommentEditor } from '../../tasks/components/task-comment-editor'
import { AttachmentViewerModal } from '../../tasks/components/attachment-viewer-modal'
import { useProjectDetail } from '../../projects/hooks/use-projects'
import { useAuthStore } from '../../auth/store/auth-store'

type Props = {
    open: boolean
    projectId: string
    taskId: string | null
    onClose: () => void
    availableStatuses?: { id: string; name: string }[]
    onChangeStatus?: (taskId: string, statusId: string) => Promise<void>
}

type TimelineItem =
    | {
        id: string
        kind: 'comment'
        createdAt: string
        actor: {
            id: string
            fullName: string
            avatarUrl?: string | null
        } | null
        content: string
        attachments?: {
            id: string
            fileName: string
            fileUrl: string
            mimeType?: string | null
            sizeBytes?: number | null
        }[]
        reactions?: {
            emoji: string
            count: number
            reactedByMe: boolean
        }[]
    }
    | {
        id: string
        kind: 'history'
        createdAt: string
        actor: {
            id: string
            fullName: string
            avatarUrl?: string | null
        } | null
        message: string
    }

type OpenMenu = null | 'date' | 'member'

const COMMENT_REACTIONS = ['👍', '❤️', '😂', '😮', '🎉', '🔥']

export function TaskDetailModal({
    open,
    projectId,
    taskId,
    onClose,
    availableStatuses = [],
    onChangeStatus,
}: Props) {
    const { data: detailData, isLoading: isDetailLoading } = useTaskDetail(
        projectId,
        taskId ?? undefined,
    )

    const { data: commentsData, isLoading: isCommentsLoading } =
        useTaskComments(projectId, taskId ?? undefined)

    const { data: historiesData, isLoading: isHistoriesLoading } =
        useTaskHistories(projectId, taskId ?? undefined)

    const { data: taskAttachmentsData, isLoading: isTaskAttachmentsLoading } =
        useTaskAttachments(projectId, taskId ?? undefined)

    const { data: membersData } = useProjectMembersForTask(projectId)
    const { data: projectData } = useProjectDetail(projectId)
    const user = useAuthStore((state) => state.user)

    const createCommentMutation = useCreateTaskComment(projectId, taskId || '')
    const updateTaskMutation = useUpdateTask(projectId, taskId || '')
    const updateCommentMutation = useUpdateTaskComment(projectId, taskId || '')
    const deleteCommentMutation = useDeleteTaskComment(projectId, taskId || '')
    const addReactionMutation = useAddTaskCommentReaction(projectId, taskId || '')
    const removeReactionMutation = useRemoveTaskCommentReaction(
        projectId,
        taskId || '',
    )

    const createTaskAttachmentsMutation = useCreateTaskAttachments(
        projectId,
        taskId || '',
    )

    const deleteTaskAttachmentMutation = useDeleteTaskAttachment(
        projectId,
        taskId || '',
    )
    const deleteTaskMutation = useDeleteTask(projectId)

    const [commentHtml, setCommentHtml] = useState('')
    const [commentEditorVersion, setCommentEditorVersion] = useState(0)

    const [openMenu, setOpenMenu] = useState<OpenMenu>(null)
    const [descriptionDraft, setDescriptionDraft] = useState('')
    const [isEditingDescription, setIsEditingDescription] = useState(false)
    const [memberKeyword, setMemberKeyword] = useState('')
    const [dueDateDraft, setDueDateDraft] = useState('')
    const [dueTimeDraft, setDueTimeDraft] = useState('09:00')
    const [selectedStatusId, setSelectedStatusId] = useState('')

    const [commentSelectedFiles, setCommentSelectedFiles] = useState<File[]>([])
    const commentFileInputRef = useRef<HTMLInputElement | null>(null)

    const taskAttachmentInputRef = useRef<HTMLInputElement | null>(null)

    const [editingCommentId, setEditingCommentId] = useState<string | null>(
        null,
    )
    const [editingCommentHtml, setEditingCommentHtml] = useState('')
    const [editingEditorVersion, setEditingEditorVersion] = useState(0)

    const [selectedAttachment, setSelectedAttachment] = useState<{
        id: string
        fileName: string
        fileUrl: string
        mimeType?: string | null
        sizeBytes?: number | null
    } | null>(null)

    const [openReactionCommentId, setOpenReactionCommentId] = useState<
        string | null
    >(null)

    const task = detailData?.data ?? null
    const comments = commentsData?.data ?? []
    const histories = historiesData?.data ?? []
    const taskAttachments = taskAttachmentsData?.data ?? []
    const members = membersData?.data ?? []
    const project = projectData?.data
    const roleCode = project?.myRole?.code.toLowerCase()
    const canDeleteTask = Boolean(
        project?.myPermissions?.includes('task.delete') &&
            (user?.systemRole === 'ADMIN' ||
                roleCode === 'admin' ||
                roleCode === 'manager' ||
                task?.reporter?.id === user?.id),
    )
    // Mirror backend rules: task.update for edits/attachments/assignee/status,
    // task.comment for comments; edit/delete a comment = its author or the project owner.
    const hasPermission = (code: string) =>
        user?.systemRole === 'ADMIN' || !!project?.myPermissions?.includes(code)
    const canUpdateTask = hasPermission('task.update')
    const canComment = hasPermission('task.comment')
    const canManageComment = (authorId?: string) =>
        canComment && !!user && (authorId === user.id || project?.owner?.id === user.id)

    useEffect(() => {
        if (!open) return

        function handleEsc(event: KeyboardEvent) {
            if (event.key === 'Escape') onClose()
        }

        document.addEventListener('keydown', handleEsc)
        return () => document.removeEventListener('keydown', handleEsc)
    }, [open, onClose])

    useEffect(() => {
        if (open) {
            document.body.style.overflow = 'hidden'
        } else {
            document.body.style.overflow = ''
        }

        return () => {
            document.body.style.overflow = ''
        }
    }, [open])

    useEffect(() => {
        if (!open) {
            setCommentHtml('')
            setCommentSelectedFiles([])
            setOpenMenu(null)
            setSelectedAttachment(null)
            setEditingCommentId(null)
            setEditingCommentHtml('')
            setOpenReactionCommentId(null)
        }
    }, [open])

    useEffect(() => {
        if (task) {
            setDescriptionDraft(task.description || '')
            setSelectedStatusId(task.status?.id || '')

            const dueDateValue = task.dueDate ? new Date(task.dueDate) : null
            setDueDateDraft(
                dueDateValue ? formatDateInputValue(dueDateValue) : '',
            )
            setDueTimeDraft(
                dueDateValue ? formatTimeInputValue(dueDateValue) : '09:00',
            )
        }
    }, [task])

    const timeline = useMemo<TimelineItem[]>(() => {
        const commentItems: TimelineItem[] = comments.map((item) => ({
            id: item.id,
            kind: 'comment',
            createdAt: item.createdAt,
            actor: item.author
                ? {
                    id: item.author.id,
                    fullName: item.author.fullName,
                    avatarUrl: item.author.avatarUrl ?? null,
                }
                : null,
            content: item.content,
            attachments: item.attachments?.map((attachment) => ({
                id: attachment.id,
                fileName: attachment.fileName,
                fileUrl: attachment.fileUrl,
                mimeType: attachment.mimeType ?? null,
                sizeBytes: attachment.sizeBytes ?? null,
            })),
            reactions: item.reactions?.map((reaction) => ({
                emoji: reaction.emoji,
                count: reaction.count,
                reactedByMe: reaction.reactedByMe,
            })),
        }))

        const historyItems: TimelineItem[] = histories.map((item) => ({
            id: item.id,
            kind: 'history',
            createdAt: item.createdAt,
            actor: item.changedBy
                ? {
                    id: item.changedBy.id,
                    fullName: item.changedBy.fullName,
                    avatarUrl: item.changedBy.avatarUrl ?? null,
                }
                : null,
            message: buildHistoryMessage(
                item.fieldName,
                item.oldValue,
                item.newValue,
            ),
        }))

        return [...commentItems, ...historyItems].sort(
            (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime(),
        )
    }, [comments, histories])

    const filteredMembers = useMemo(() => {
        const keyword = memberKeyword.trim().toLowerCase()
        if (!keyword) return members

        return members.filter((member) =>
            member.user.fullName.toLowerCase().includes(keyword),
        )
    }, [members, memberKeyword])

    const isLoading =
        isDetailLoading ||
        isCommentsLoading ||
        isHistoriesLoading ||
        isTaskAttachmentsLoading

    const canChangeStatus =
        canUpdateTask && !!taskId && availableStatuses.length > 0 && !!onChangeStatus

    const currentStatusId = selectedStatusId || task?.status?.id || ''

    const currentStatusName =
        availableStatuses.find((status) => status.id === currentStatusId)
            ?.name ||
        task?.status?.name ||
        'Unknown'

    if (!open || !taskId) return null

    async function handleCommentSubmit() {
        const plain = stripHtml(commentHtml).trim()
        if (!plain) return

        const formData = new FormData()
        formData.append('content', commentHtml)

        for (const file of commentSelectedFiles) {
            formData.append('files', file)
        }

        await createCommentMutation.mutateAsync(formData)

        setCommentHtml('')
        setCommentSelectedFiles([])
        setCommentEditorVersion((prev) => prev + 1)

        if (commentFileInputRef.current) {
            commentFileInputRef.current.value = ''
        }
    }

    async function handleSaveEditedComment() {
        const plain = stripHtml(editingCommentHtml).trim()
        if (!editingCommentId || !plain) return

        await updateCommentMutation.mutateAsync({
            commentId: editingCommentId,
            content: editingCommentHtml,
        })

        setEditingCommentId(null)
        setEditingCommentHtml('')
        setEditingEditorVersion((prev) => prev + 1)
    }

    async function handleDeleteComment(commentId: string) {
        const confirmed = window.confirm('Delete this comment?')
        if (!confirmed) return

        await deleteCommentMutation.mutateAsync(commentId)

        if (editingCommentId === commentId) {
            setEditingCommentId(null)
            setEditingCommentHtml('')
        }
    }

    async function handleSaveDescription() {
        await updateTaskMutation.mutateAsync({
            description: descriptionDraft.trim(),
        })

        setIsEditingDescription(false)
    }

    async function handleAssignMember(userId: string) {
        await updateTaskMutation.mutateAsync({
            assigneeUserId: userId,
        })

        setOpenMenu(null)
        setMemberKeyword('')
    }

    async function handleSaveDueDate() {
        if (!dueDateDraft) return

        const iso = combineDateAndTimeToIso(dueDateDraft, dueTimeDraft)

        await updateTaskMutation.mutateAsync({
            dueDate: iso,
        })

        setOpenMenu(null)
    }

    async function handleStatusChange(statusId: string) {
        if (!taskId || !onChangeStatus) return
        if (statusId === currentStatusId) return

        const previousStatusId = currentStatusId
        setSelectedStatusId(statusId)

        try {
            await onChangeStatus(taskId, statusId)
        } catch {
            setSelectedStatusId(previousStatusId)
        }
    }

    async function handleToggleReaction(
        commentId: string,
        emoji: string,
        reactedByMe?: boolean,
    ) {
        if (reactedByMe) {
            await removeReactionMutation.mutateAsync({ commentId, emoji })
        } else {
            await addReactionMutation.mutateAsync({ commentId, emoji })
        }

        setOpenReactionCommentId(null)
    }

    function handlePickCommentFiles() {
        commentFileInputRef.current?.click()
    }

    function handleCommentFilesSelected(event: ChangeEvent<HTMLInputElement>) {
        const files = Array.from(event.target.files || [])
        if (!files.length) return

        setCommentSelectedFiles((prev) => {
            const merged = [...prev]

            for (const file of files) {
                const exists = merged.some(
                    (item) =>
                        item.name === file.name &&
                        item.size === file.size &&
                        item.lastModified === file.lastModified,
                )

                if (!exists) merged.push(file)
            }

            return merged
        })

        event.target.value = ''
    }

    function handleRemoveCommentSelectedFile(index: number) {
        setCommentSelectedFiles((prev) => prev.filter((_, i) => i !== index))
    }

    function handlePickTaskAttachments() {
        if (createTaskAttachmentsMutation.isPending) return
        taskAttachmentInputRef.current?.click()
    }

    async function handleTaskAttachmentFilesSelected(
        event: ChangeEvent<HTMLInputElement>,
    ) {
        const input = event.currentTarget
        const files = Array.from(input.files || [])

        if (!files.length || !taskId) {
            input.value = ''
            return
        }

        const formData = new FormData()

        for (const file of files) {
            formData.append('files', file)
        }

        try {
            await createTaskAttachmentsMutation.mutateAsync(formData)
        } finally {
            input.value = ''
        }
    }

    async function handleDeleteTaskAttachment(attachmentId: string) {
        const confirmed = window.confirm('Delete this attachment?')
        if (!confirmed) return

        await deleteTaskAttachmentMutation.mutateAsync(attachmentId)

        if (selectedAttachment?.id === attachmentId) {
            setSelectedAttachment(null)
        }
    }

    async function handleDeleteTask() {
        if (!task || !window.confirm(`Delete ${task.taskCode}? You can restore it from Trash.`)) {
            return
        }

        try {
            await deleteTaskMutation.mutateAsync(task.id)
            onClose()
        } catch {
            window.alert('Unable to delete this task.')
        }
    }

    function startEditComment(commentId: string, content: string) {
        setEditingCommentId(commentId)
        setEditingCommentHtml(content)
        setEditingEditorVersion((prev) => prev + 1)
    }

    return (
        <>
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4">
                <div className="relative flex h-[82vh] w-full max-w-[1120px] overflow-hidden rounded-2xl bg-white shadow-2xl">
                    {canDeleteTask && (
                        <button
                            type="button"
                            title="Delete task"
                            onClick={() => void handleDeleteTask()}
                            disabled={deleteTaskMutation.isPending}
                            className="absolute right-14 top-4 z-20 rounded-full p-2 text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                        >
                            {deleteTaskMutation.isPending ? (
                                <Loader2 className="animate-spin" size={18} />
                            ) : (
                                <Trash2 size={18} />
                            )}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close task details"
                        className="absolute right-4 top-4 z-20 rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                    >
                        <X size={18} />
                    </button>

                    {isLoading ? (
                        <div className="flex h-full w-full items-center justify-center gap-3 text-slate-500">
                            <Loader2 size={18} className="animate-spin" />
                            Loading task details...
                        </div>
                    ) : task ? (
                        <div className="flex h-full w-full flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
                            <div className="min-w-0 flex-1 p-6 lg:overflow-y-auto">
                                <div className="mb-4">
                                    {canChangeStatus ? (
                                        <select
                                            value={currentStatusId}
                                            onChange={(e) => {
                                                if (!e.target.value) return
                                                void handleStatusChange(
                                                    e.target.value,
                                                )
                                            }}
                                            className="rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500"
                                        >
                                            {availableStatuses.map(
                                                (status) => (
                                                    <option
                                                        key={status.id}
                                                        value={status.id}
                                                    >
                                                        {status.name}
                                                    </option>
                                                ),
                                            )}
                                        </select>
                                    ) : (
                                        <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700">
                                            {currentStatusName}
                                        </div>
                                    )}
                                </div>

                                <div className="mb-4 flex items-start gap-3 pr-10">
                                    <div className="mt-1 h-5 w-5 rounded-full border-2 border-slate-400" />
                                    <div className="min-w-0 flex-1">
                                        <h2 className="text-[22px] font-semibold text-slate-900">
                                            {task.title}
                                        </h2>
                                        <p className="mt-1 text-sm text-slate-500">
                                            in list{' '}
                                            <span className="font-medium text-slate-700">
                                                {currentStatusName}
                                            </span>
                                        </p>
                                    </div>
                                </div>

                                {canUpdateTask && <div className="mb-8 flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setOpenMenu((prev) =>
                                                prev === 'member'
                                                    ? null
                                                    : 'member',
                                            )
                                        }
                                        className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition ${openMenu === 'member'
                                                ? 'border-slate-700 bg-slate-700 text-white'
                                                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                            }`}
                                    >
                                        <Plus size={16} />
                                        Add
                                    </button>

                                    <div className="relative">
                                        <ModalActionButton
                                            active={openMenu === 'date'}
                                            icon={<CalendarDays size={16} />}
                                            label="Dates"
                                            onClick={() =>
                                                setOpenMenu((prev) =>
                                                    prev === 'date'
                                                        ? null
                                                        : 'date',
                                                )
                                            }
                                        />

                                        {openMenu === 'date' && (
                                            <PopoverCard
                                                title="Dates"
                                                onClose={() =>
                                                    setOpenMenu(null)
                                                }
                                            >
                                                <div className="space-y-3">
                                                    <div>
                                                        <label className="mb-1 block text-xs font-semibold text-slate-500">
                                                            Due date
                                                        </label>
                                                        <input
                                                            type="date"
                                                            value={
                                                                dueDateDraft
                                                            }
                                                            onChange={(e) =>
                                                                setDueDateDraft(
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="mb-1 block text-xs font-semibold text-slate-500">
                                                            Time
                                                        </label>
                                                        <input
                                                            type="time"
                                                            value={
                                                                dueTimeDraft
                                                            }
                                                            onChange={(e) =>
                                                                setDueTimeDraft(
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                                                        />
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            void handleSaveDueDate()
                                                        }
                                                        disabled={
                                                            !dueDateDraft ||
                                                            updateTaskMutation.isPending
                                                        }
                                                        className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                                                    >
                                                        {updateTaskMutation.isPending
                                                            ? 'Saving...'
                                                            : 'Save'}
                                                    </button>
                                                </div>
                                            </PopoverCard>
                                        )}
                                    </div>

                                    <div className="relative">
                                        <ModalActionButton
                                            active={openMenu === 'member'}
                                            icon={<UserPlus size={16} />}
                                            label="Members"
                                            onClick={() =>
                                                setOpenMenu((prev) =>
                                                    prev === 'member'
                                                        ? null
                                                        : 'member',
                                                )
                                            }
                                        />

                                        {openMenu === 'member' && (
                                            <PopoverCard
                                                title="Members"
                                                onClose={() =>
                                                    setOpenMenu(null)
                                                }
                                            >
                                                <div className="space-y-3">
                                                    <input
                                                        value={memberKeyword}
                                                        onChange={(e) =>
                                                            setMemberKeyword(
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder="Search members"
                                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                                                    />

                                                    <div className="max-h-72 space-y-1 overflow-y-auto">
                                                        {filteredMembers.map(
                                                            (member) => {
                                                                const active =
                                                                    task
                                                                        .assignee
                                                                        ?.id ===
                                                                    member.user
                                                                        .id

                                                                return (
                                                                    <button
                                                                        key={
                                                                            member.id
                                                                        }
                                                                        type="button"
                                                                        onClick={() =>
                                                                            void handleAssignMember(
                                                                                member
                                                                                    .user
                                                                                    .id,
                                                                            )
                                                                        }
                                                                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${active
                                                                                ? 'bg-slate-100'
                                                                                : 'hover:bg-slate-50'
                                                                            }`}
                                                                    >
                                                                        <Avatar
                                                                            fullName={
                                                                                member
                                                                                    .user
                                                                                    .fullName
                                                                            }
                                                                            avatarUrl={
                                                                                member
                                                                                    .user
                                                                                    .avatarUrl ??
                                                                                null
                                                                            }
                                                                            size="sm"
                                                                        />

                                                                        <div className="min-w-0 flex-1">
                                                                            <p className="truncate text-sm font-medium text-slate-900">
                                                                                {
                                                                                    member
                                                                                        .user
                                                                                        .fullName
                                                                                }
                                                                            </p>
                                                                        </div>
                                                                    </button>
                                                                )
                                                            },
                                                        )}

                                                        {filteredMembers.length ===
                                                            0 && (
                                                                <div className="rounded-lg border border-dashed border-slate-300 p-3 text-sm text-slate-500">
                                                                    No matching members.
                                                                </div>
                                                            )}
                                                    </div>
                                                </div>
                                            </PopoverCard>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handlePickTaskAttachments}
                                        disabled={
                                            createTaskAttachmentsMutation.isPending
                                        }
                                        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <Paperclip size={16} />
                                        {createTaskAttachmentsMutation.isPending
                                            ? 'Loading...'
                                            : 'Attach'}
                                    </button>
                                </div>}

                                <section className="mb-8">
                                    <h3 className="mb-3 text-sm font-semibold text-slate-700">
                                        Members
                                    </h3>

                                    <div className="flex items-center gap-2">
                                        {task.assignee ? (
                                            <Avatar
                                                fullName={
                                                    task.assignee.fullName
                                                }
                                                avatarUrl={
                                                    task.assignee.avatarUrl ??
                                                    null
                                                }
                                                size="md"
                                            />
                                        ) : (
                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                                                <UserPlus size={18} />
                                            </div>
                                        )}

                                        {canUpdateTask && <button
                                            type="button"
                                            onClick={() =>
                                                setOpenMenu('member')
                                            }
                                            aria-label="Assign member"
                                            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
                                        >
                                            <Plus size={18} />
                                        </button>}
                                    </div>
                                </section>

                                <section className="mb-8">
                                    <div className="mb-3 flex items-center gap-2">
                                        <AlignLeft
                                            size={18}
                                            className="text-slate-700"
                                        />
                                        <h3 className="text-lg font-semibold text-slate-900">
                                            Description
                                        </h3>
                                    </div>

                                    {!canUpdateTask ? (
                                        <p className="w-full whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
                                            {task.description?.trim() || 'No description.'}
                                        </p>
                                    ) : !isEditingDescription ? (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setIsEditingDescription(true)
                                            }
                                            className="w-full rounded-xl border border-slate-300 bg-white p-4 text-left text-sm text-slate-500 hover:bg-slate-50"
                                        >
                                            {task.description?.trim()
                                                ? task.description
                                                : 'Add a more detailed description...'}
                                        </button>
                                    ) : (
                                        <div className="rounded-xl border border-slate-300 bg-white p-4">
                                            <textarea
                                                value={descriptionDraft}
                                                onChange={(e) =>
                                                    setDescriptionDraft(
                                                        e.target.value,
                                                    )
                                                }
                                                rows={5}
                                                className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                                            />

                                            <div className="mt-3 flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        void handleSaveDescription()
                                                    }
                                                    disabled={
                                                        updateTaskMutation.isPending
                                                    }
                                                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                                                >
                                                    {updateTaskMutation.isPending
                                                        ? 'Saving...'
                                                        : 'Save'}
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setDescriptionDraft(
                                                            task.description ||
                                                            '',
                                                        )
                                                        setIsEditingDescription(
                                                            false,
                                                        )
                                                    }}
                                                    className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </section>

                                <section>
                                    <div className="mb-3 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Paperclip
                                                size={18}
                                                className="text-slate-700"
                                            />
                                            <h3 className="text-lg font-semibold text-slate-900">
                                                Attachments
                                            </h3>
                                        </div>

                                        {canUpdateTask && <button
                                            type="button"
                                            onClick={
                                                handlePickTaskAttachments
                                            }
                                            disabled={
                                                createTaskAttachmentsMutation.isPending
                                            }
                                            className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {createTaskAttachmentsMutation.isPending
                                                ? 'Loading...'
                                                : 'Add'}
                                        </button>}
                                    </div>

                                    <input
                                        ref={taskAttachmentInputRef}
                                        type="file"
                                        multiple
                                        onChange={
                                            handleTaskAttachmentFilesSelected
                                        }
                                        className="hidden"
                                    />

                                    {taskAttachments.length > 0 ? (
                                        <div className="space-y-3">
                                            {taskAttachments.map(
                                                (attachment) => (
                                                    <div
                                                        key={attachment.id}
                                                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3"
                                                    >
                                                        <div className="flex min-w-0 items-center gap-3">
                                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-semibold text-slate-700">
                                                                {getExtensionLabel(
                                                                    attachment.fileName,
                                                                )}
                                                            </div>

                                                            <div className="min-w-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setSelectedAttachment(
                                                                            {
                                                                                id: attachment.id,
                                                                                fileName:
                                                                                    attachment.fileName,
                                                                                fileUrl:
                                                                                    attachment.fileUrl,
                                                                                mimeType:
                                                                                    attachment.mimeType ??
                                                                                    null,
                                                                                sizeBytes:
                                                                                    attachment.sizeBytes ??
                                                                                    null,
                                                                            },
                                                                        )
                                                                    }
                                                                    className="block max-w-[360px] truncate text-left font-medium text-slate-900 hover:underline"
                                                                >
                                                                    {
                                                                        attachment.fileName
                                                                    }
                                                                </button>

                                                                <p className="text-xs text-slate-500">
                                                                    {attachment.createdAt
                                                                        ? formatTimeAgo(
                                                                            attachment.createdAt,
                                                                        )
                                                                        : 'Added'}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setSelectedAttachment(
                                                                        {
                                                                            id: attachment.id,
                                                                            fileName:
                                                                                attachment.fileName,
                                                                            fileUrl:
                                                                                attachment.fileUrl,
                                                                            mimeType:
                                                                                attachment.mimeType ??
                                                                                null,
                                                                            sizeBytes:
                                                                                attachment.sizeBytes ??
                                                                                null,
                                                                        },
                                                                    )
                                                                }
                                                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                                                            >
                                                                <Paperclip
                                                                    size={16}
                                                                />
                                                            </button>

                                                            {canUpdateTask && <button
                                                                type="button"
                                                                aria-label={`Delete ${attachment.fileName}`}
                                                                onClick={() =>
                                                                    void handleDeleteTaskAttachment(
                                                                        attachment.id,
                                                                    )
                                                                }
                                                                disabled={
                                                                    deleteTaskAttachmentMutation.isPending
                                                                }
                                                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                                                            >
                                                                <X
                                                                    size={16}
                                                                />
                                                            </button>}
                                                        </div>
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    ) : (
                                        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
                                            No attachments yet.
                                        </div>
                                    )}
                                </section>
                                <section className="mt-6 border-t border-slate-200 pt-6">
                                <div className="mb-4 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <MessageSquare
                                            size={18}
                                            className="text-slate-700"
                                        />
                                        <h3 className="text-lg font-semibold text-slate-900">
                                            Comments and activity
                                        </h3>
                                    </div>
                                </div>

                                {canComment && <>
                                <TaskCommentEditor
                                    key={`new-comment-${commentEditorVersion}`}
                                    value={commentHtml}
                                    onChange={setCommentHtml}
                                    onAttachClick={handlePickCommentFiles}
                                />

                                <input
                                    ref={commentFileInputRef}
                                    type="file"
                                    multiple
                                    onChange={handleCommentFilesSelected}
                                    className="hidden"
                                />

                                {commentSelectedFiles.length > 0 && (
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        {commentSelectedFiles.map(
                                            (file, index) => (
                                                <div
                                                    key={`${file.name}-${file.lastModified}-${index}`}
                                                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                                                >
                                                    <Paperclip size={14} />
                                                    <span className="max-w-[180px] truncate">
                                                        {file.name}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleRemoveCommentSelectedFile(
                                                                index,
                                                            )
                                                        }
                                                        className="text-slate-400 hover:text-red-500"
                                                    >
                                                        <X size={14} />
                                                    </button>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                )}

                                <div className="mt-3">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            void handleCommentSubmit()
                                        }
                                        disabled={
                                            !stripHtml(commentHtml).trim() ||
                                            createCommentMutation.isPending
                                        }
                                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                                    >
                                        {createCommentMutation.isPending
                                            ? 'Sending...'
                                            : 'Save'}
                                    </button>
                                </div>
                                </>}

                                <div className="mt-5 space-y-4">
                                    {timeline.length > 0 ? (
                                        timeline.map((item) => (
                                            <div
                                                key={`${item.kind}-${item.id}`}
                                                className="flex gap-3"
                                            >
                                                <Avatar
                                                    fullName={
                                                        item.actor
                                                            ?.fullName || 'U'
                                                    }
                                                    avatarUrl={
                                                        item.actor
                                                            ?.avatarUrl ?? null
                                                    }
                                                    size="sm"
                                                />

                                                <div className="min-w-0 flex-1">
                                                    <div className="mb-1 flex flex-wrap items-center gap-2">
                                                        <span className="font-semibold text-slate-900">
                                                            {item.actor
                                                                ?.fullName ||
                                                                'User'}
                                                        </span>
                                                        <span className="text-xs text-blue-600">
                                                            {formatTimeAgo(
                                                                item.createdAt,
                                                            )}
                                                        </span>
                                                    </div>

                                                    {item.kind ===
                                                        'comment' ? (
                                                        <div className="space-y-2">
                                                            {editingCommentId ===
                                                                item.id ? (
                                                                <div className="space-y-3">
                                                                    <TaskCommentEditor
                                                                        key={`edit-comment-${item.id}-${editingEditorVersion}`}
                                                                        value={
                                                                            editingCommentHtml
                                                                        }
                                                                        onChange={
                                                                            setEditingCommentHtml
                                                                        }
                                                                        onAttachClick={
                                                                            undefined
                                                                        }
                                                                    />

                                                                    <div className="flex items-center gap-2">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                void handleSaveEditedComment()
                                                                            }
                                                                            disabled={
                                                                                !stripHtml(
                                                                                    editingCommentHtml,
                                                                                ).trim() ||
                                                                                updateCommentMutation.isPending
                                                                            }
                                                                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                                                                        >
                                                                            {updateCommentMutation.isPending
                                                                                ? 'Saving...'
                                                                                : 'Save'}
                                                                        </button>

                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                setEditingCommentId(
                                                                                    null,
                                                                                )
                                                                                setEditingCommentHtml(
                                                                                    '',
                                                                                )
                                                                            }}
                                                                            className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"
                                                                        >
                                                                            Cancel
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <>
                                                                    <div
                                                                        className="prose prose-sm max-w-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm"
                                                                        dangerouslySetInnerHTML={{
                                                                            __html: DOMPurify.sanitize(
                                                                                item.content,
                                                                            ),
                                                                        }}
                                                                    />

                                                                    {item.attachments &&
                                                                        item
                                                                            .attachments
                                                                            .length >
                                                                        0 && (
                                                                            <div className="flex flex-wrap gap-2">
                                                                                {item.attachments.map(
                                                                                    (
                                                                                        attachment,
                                                                                    ) => (
                                                                                        <button
                                                                                            key={
                                                                                                attachment.id
                                                                                            }
                                                                                            type="button"
                                                                                            onClick={() =>
                                                                                                setSelectedAttachment(
                                                                                                    {
                                                                                                        id: attachment.id,
                                                                                                        fileName:
                                                                                                            attachment.fileName,
                                                                                                        fileUrl:
                                                                                                            attachment.fileUrl,
                                                                                                        mimeType:
                                                                                                            attachment.mimeType ??
                                                                                                            null,
                                                                                                        sizeBytes:
                                                                                                            attachment.sizeBytes ??
                                                                                                            null,
                                                                                                    },
                                                                                                )
                                                                                            }
                                                                                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-blue-600 hover:underline"
                                                                                        >
                                                                                            <Paperclip
                                                                                                size={
                                                                                                    14
                                                                                                }
                                                                                            />
                                                                                            <span className="max-w-[180px] truncate">
                                                                                                {
                                                                                                    attachment.fileName
                                                                                                }
                                                                                            </span>
                                                                                        </button>
                                                                                    ),
                                                                                )}
                                                                            </div>
                                                                        )}

                                                                    {canComment && <div className="flex items-center gap-3 text-xs text-slate-500">
                                                                        <div className="relative">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    setOpenReactionCommentId(
                                                                                        (
                                                                                            prev,
                                                                                        ) =>
                                                                                            prev ===
                                                                                                item.id
                                                                                                ? null
                                                                                                : item.id,
                                                                                    )
                                                                                }
                                                                                className="hover:text-slate-700 hover:underline"
                                                                            >
                                                                                🙂
                                                                                React
                                                                            </button>

                                                                            {openReactionCommentId ===
                                                                                item.id && (
                                                                                    <div className="absolute left-0 top-6 z-30 flex items-center gap-1 rounded-full border border-slate-200 bg-white p-2 shadow-lg">
                                                                                        {COMMENT_REACTIONS.map(
                                                                                            (
                                                                                                emoji,
                                                                                            ) => {
                                                                                                const existing =
                                                                                                    item.reactions?.find(
                                                                                                        (
                                                                                                            reaction,
                                                                                                        ) =>
                                                                                                            reaction.emoji ===
                                                                                                            emoji,
                                                                                                    )

                                                                                                return (
                                                                                                    <button
                                                                                                        key={
                                                                                                            emoji
                                                                                                        }
                                                                                                        type="button"
                                                                                                        onClick={() =>
                                                                                                            void handleToggleReaction(
                                                                                                                item.id,
                                                                                                                emoji,
                                                                                                                existing?.reactedByMe,
                                                                                                            )
                                                                                                        }
                                                                                                        className={`flex h-9 w-9 items-center justify-center rounded-full text-lg ${existing?.reactedByMe
                                                                                                                ? 'bg-blue-50'
                                                                                                                : 'hover:bg-slate-100'
                                                                                                            }`}
                                                                                                    >
                                                                                                        {
                                                                                                            emoji
                                                                                                        }
                                                                                                    </button>
                                                                                                )
                                                                                            },
                                                                                        )}
                                                                                    </div>
                                                                                )}
                                                                        </div>

                                                                        {canManageComment(item.actor?.id) && <>
                                                                        <span>
                                                                            •
                                                                        </span>

                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                startEditComment(
                                                                                    item.id,
                                                                                    item.content,
                                                                                )
                                                                            }
                                                                            className="hover:text-slate-700 hover:underline"
                                                                        >
                                                                            Edit
                                                                        </button>

                                                                        <span>
                                                                            •
                                                                        </span>

                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                void handleDeleteComment(
                                                                                    item.id,
                                                                                )
                                                                            }
                                                                            className="hover:text-red-600 hover:underline"
                                                                        >
                                                                            Delete
                                                                        </button>
                                                                        </>}
                                                                    </div>}

                                                                    {item.reactions &&
                                                                        item
                                                                            .reactions
                                                                            .length >
                                                                        0 && (
                                                                            <div className="flex flex-wrap gap-2">
                                                                                {item.reactions.map(
                                                                                    (
                                                                                        reaction,
                                                                                    ) => (
                                                                                        <button
                                                                                            key={
                                                                                                reaction.emoji
                                                                                            }
                                                                                            type="button"
                                                                                            disabled={!canComment}
                                                                                            onClick={() =>
                                                                                                void handleToggleReaction(
                                                                                                    item.id,
                                                                                                    reaction.emoji,
                                                                                                    reaction.reactedByMe,
                                                                                                )
                                                                                            }
                                                                                            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm ${reaction.reactedByMe
                                                                                                    ? 'border-blue-200 bg-blue-50 text-blue-700'
                                                                                                    : 'border-slate-200 bg-white text-slate-700'
                                                                                                }`}
                                                                                        >
                                                                                            <span>
                                                                                                {
                                                                                                    reaction.emoji
                                                                                                }
                                                                                            </span>
                                                                                            <span>
                                                                                                {
                                                                                                    reaction.count
                                                                                                }
                                                                                            </span>
                                                                                        </button>
                                                                                    ),
                                                                                )}
                                                                            </div>
                                                                        )}
                                                                </>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <p className="text-sm text-slate-700">
                                                            {item.message}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
                                            No activity or comments yet.
                                        </div>
                                    )}
                                </div>
                                </section>
                            </div>
                            {project?.myPermissions?.some(p => ['task.view', 'task.update', 'task.assign'].includes(p)) && <aside className="w-full shrink-0 bg-slate-50 p-5 pt-16 lg:w-[360px] lg:overflow-y-auto">
                              <div className="space-y-4"><SchedulePanel projectId={projectId} taskId={task.id} /><TaskSkillsPanel key={task.id} projectId={projectId} taskId={task.id} />
                              {project.myPermissions?.includes('task.assign') && <AssigneeSuggestions projectId={projectId} taskId={task.id} assigneeId={task.assignee?.id} />}</div>
                            </aside>}
                        </div>
                    ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-500">
                            Unable to load task details.
                        </div>
                    )}
                </div>
            </div>

            <AttachmentViewerModal
                open={!!selectedAttachment}
                attachment={selectedAttachment}
                onClose={() => setSelectedAttachment(null)}
            />
        </>
    )
}

function ModalActionButton({
    icon,
    label,
    active,
    onClick,
}: {
    icon: ReactNode
    label: string
    active?: boolean
    onClick: () => void
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition ${active
                    ? 'border-slate-700 bg-slate-700 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
        >
            {icon}
            {label}
        </button>
    )
}

function PopoverCard({
    title,
    children,
    onClose,
}: {
    title: string
    children: ReactNode
    onClose: () => void
}) {
    return (
        <div className="absolute left-0 top-[calc(100%+8px)] z-30 w-[306px] rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
                <div className="w-8" />
                <h4 className="text-sm font-semibold text-slate-700">
                    {title}
                </h4>
                <button
                    type="button"
                    onClick={onClose}
                    className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                >
                    <X size={16} />
                </button>
            </div>
            {children}
        </div>
    )
}

function Avatar({
    fullName,
    avatarUrl,
    size = 'md',
}: {
    fullName: string
    avatarUrl?: string | null
    size?: 'sm' | 'md'
}) {
    const sizeClass = size === 'sm' ? 'h-9 w-9 text-sm' : 'h-10 w-10 text-sm'

    if (avatarUrl) {
        return (
            <img
                src={avatarUrl}
                alt={fullName}
                className={`${sizeClass} rounded-full object-cover`}
            />
        )
    }

    return (
        <div
            className={`flex ${sizeClass} items-center justify-center rounded-full bg-green-600 font-semibold text-white`}
        >
            {getInitials(fullName)}
        </div>
    )
}

function getInitials(name: string) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((item) => item[0]?.toUpperCase())
        .join('')
}

function getExtensionLabel(fileName: string) {
    const parts = fileName.split('.')
    if (parts.length <= 1) return 'FILE'
    return parts.pop()!.toUpperCase()
}

function formatTimeAgo(dateString: string) {
    const date = new Date(dateString)
    const diff = Date.now() - date.getTime()

    const minute = 60 * 1000
    const hour = 60 * minute
    const day = 24 * hour

    if (diff < minute) return 'just now'
    if (diff < hour) return `${Math.floor(diff / minute)} minutes ago`
    if (diff < day) return `${Math.floor(diff / hour)} hours ago`
    return `${Math.floor(diff / day)} days ago`
}

function formatDateInputValue(date: Date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

function formatTimeInputValue(date: Date) {
    const hour = String(date.getHours()).padStart(2, '0')
    const minute = String(date.getMinutes()).padStart(2, '0')
    return `${hour}:${minute}`
}

function combineDateAndTimeToIso(dateValue: string, timeValue: string) {
    const [year, month, day] = dateValue.split('-').map(Number)
    const [hours, minutes] = timeValue.split(':').map(Number)

    const localDate = new Date(
        year,
        month - 1,
        day,
        hours || 0,
        minutes || 0,
        0,
    )

    return localDate.toISOString()
}

function buildHistoryMessage(
    fieldName: string,
    oldValue?: string | null,
    newValue?: string | null,
) {
    if (fieldName === 'status') {
        return `changed status from ${oldValue || 'none'} to ${newValue || 'none'
            }`
    }

    if (fieldName === 'assignee') {
        return `changed assignee from ${oldValue || 'none'} to ${newValue || 'none'
            }`
    }

    if (fieldName === 'priority') {
        return `changed priority from ${oldValue || 'none'} to ${newValue || 'none'
            }`
    }

    if (fieldName === 'dueDate') {
        return `changed due date from ${oldValue || 'none'} to ${newValue || 'none'
            }`
    }

    if (fieldName === 'description') {
        return 'updated the description'
    }

    if (fieldName === 'comment') {
        return 'added a comment'
    }

    return `updated ${fieldName}`
}

function stripHtml(html: string) {
    if (typeof window === 'undefined') return html

    const div = document.createElement('div')
    div.innerHTML = html

    return div.textContent || div.innerText || ''
}
