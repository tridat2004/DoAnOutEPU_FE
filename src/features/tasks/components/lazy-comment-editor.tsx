import { lazy, Suspense, type ComponentProps } from 'react'
import type { TaskCommentEditor as Editor } from './task-comment-editor'

// The rich text editor is the largest dependency, so it loads when a task is opened, not with the board.
const Loaded = lazy(() => import('./task-comment-editor').then((m) => ({ default: m.TaskCommentEditor })))

export function TaskCommentEditor(props: ComponentProps<typeof Editor>) {
  return (
    <Suspense fallback={<div role="status" className="min-h-32 rounded-xl border border-slate-200 p-3 text-sm text-slate-500">Loading editor...</div>}>
      <Loaded {...props} />
    </Suspense>
  )
}
