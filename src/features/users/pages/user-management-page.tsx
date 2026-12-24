import { useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Loader2, Search, UserPlus, X } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { ActionsMenu } from '../../../components/common/actions-menu'
import { useAuthStore } from '../../auth/store/auth-store'
import { userError, usersApi, type ManagedUser, type SystemRole } from '../api/users.api'

const PAGE_SIZE = 20

// Same rules as the API.
const details = {
  fullName: z.string().trim().min(1, 'Enter a name').max(150, 'Use at most 150 characters'),
  email: z.string().trim().min(1, 'Enter an email').email('Enter a valid email'),
  userName: z.string().trim().min(3, 'Use at least 3 characters').max(100, 'Use at most 100 characters').regex(/^[a-zA-Z0-9._]+$/, 'Use letters, numbers, dots and underscores only'),
}
const password = z.string().min(8, 'Use at least 8 characters').max(72, 'Use at most 72 characters')
  .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/, 'Include upper and lower case letters, a number and a symbol')
const editSchema = z.object(details)
const createSchema = z.object({ ...details, password, systemRole: z.enum(['USER', 'ADMIN']) })
const passwordSchema = z.object({ password })

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit' | 'password' | 'status' | 'role'; user: ManagedUser }

/** Admin-only: create accounts, edit details, suspend or reactivate, change the system role and reset passwords. */
export function UserManagementPage() {
  const client = useQueryClient()
  const me = useAuthStore(s => s.user)
  const setUser = useAuthStore(s => s.setUser)
  const [input, setInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [onlyActive, setOnlyActive] = useState(false)
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (input.trim() === keyword) return
    const timer = setTimeout(() => { setKeyword(input.trim()); setPage(1) }, 300)
    return () => clearTimeout(timer)
  }, [input, keyword])

  const users = useQuery({
    queryKey: ['admin-users', keyword, onlyActive, page],
    queryFn: () => usersApi.list({ keyword, onlyActive, page, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  })
  const meta = users.data?.meta

  const done = (message: string) => {
    setDialog(null)
    setNotice(message)
    void client.invalidateQueries({ queryKey: ['admin-users'] })
    void client.invalidateQueries({ queryKey: ['people-directory'] })
  }
  const open = (next: Dialog) => { setNotice(''); setDialog(next) }

  return <div className="mx-auto w-full min-w-0 max-w-6xl space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">User accounts</h1>
        <p className="mt-1 text-sm text-slate-500">Create accounts, reset passwords, and suspend people who leave. Their tasks and history are kept.</p>
      </div>
      <button type="button" onClick={() => open({ kind: 'create' })} className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"><UserPlus size={16} />New user</button>
    </header>

    <div className="flex flex-wrap items-center justify-between gap-3">
      <div role="group" aria-label="Filter by status" className="flex gap-1 rounded-lg bg-slate-100 p-1">
        {[{ value: false, label: 'All accounts' }, { value: true, label: 'Active only' }].map(t =>
          <button key={t.label} type="button" aria-pressed={onlyActive === t.value} onClick={() => { setOnlyActive(t.value); setPage(1) }} className={`rounded-md px-3 py-1.5 text-sm font-medium ${onlyActive === t.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>{t.label}</button>)}
      </div>
      <label className="relative w-full sm:w-72">
        <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={input} maxLength={100} onChange={e => setInput(e.target.value)} placeholder="Search name, email or username…" aria-label="Search users" className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-teal-600" />
      </label>
    </div>

    {notice && <p role="status" className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"><CheckCircle2 size={16} />{notice}</p>}

    {users.isPending ? <p className="flex items-center gap-2 py-10 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" />Loading accounts…</p>
      : users.isError ? <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Unable to load accounts. <button type="button" onClick={() => void users.refetch()} className="underline">Retry</button></p>
      : !users.data.data.length ? <p className="rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">No accounts found.</p>
      : <ul className={`divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white ${users.isFetching ? 'opacity-70' : ''}`}>
          {users.data.data.map(user => {
            const self = user.id === me?.id
            return <li key={user.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className={`text-sm font-medium ${user.isActive ? 'text-slate-900' : 'text-slate-500'}`}>{user.fullName}</span>
                  {self && <span className="text-xs text-slate-500">(you)</span>}
                  {user.systemRole === 'ADMIN' && <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[11px] font-semibold text-teal-800">Admin</span>}
                  {!user.isActive && <span className="rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-semibold text-red-700">Suspended</span>}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">{user.email} · @{user.username}</p>
              </div>
              <span className="hidden shrink-0 text-xs text-slate-500 sm:block">Created {new Date(user.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              <ActionsMenu label={`Actions for ${user.fullName}`} actions={[
                { label: 'Edit details', onClick: () => open({ kind: 'edit', user }) },
                { label: 'Reset password', onClick: () => open({ kind: 'password', user }) },
                // The API also refuses these on your own account.
                ...(self ? [] : [
                  { label: user.systemRole === 'ADMIN' ? 'Remove admin role' : 'Make admin', onClick: () => open({ kind: 'role', user }) },
                  { label: user.isActive ? 'Suspend account' : 'Reactivate account', danger: user.isActive, onClick: () => open({ kind: 'status', user }) },
                ]),
              ]} />
            </li>
          })}
        </ul>}

    {meta && <nav aria-label="Users pagination" className="flex items-center justify-between gap-3 text-sm text-slate-600">
      <span>{meta.total} {meta.total === 1 ? 'account' : 'accounts'}</span>
      {(meta.totalPages > 1 || page > 1) && <span className="flex items-center gap-3">
        Page {page} of {meta.totalPages}
        <button type="button" disabled={users.isFetching || page <= 1} onClick={() => setPage(p => p - 1)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium hover:bg-slate-50 disabled:opacity-40">Previous</button>
        <button type="button" disabled={users.isFetching || page >= meta.totalPages} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium hover:bg-slate-50 disabled:opacity-40">Next</button>
      </span>}
    </nav>}

    {dialog?.kind === 'create' && <CreateDialog onClose={() => setDialog(null)} onDone={name => done(`Created an account for ${name}.`)} />}
    {dialog?.kind === 'edit' && <EditDialog user={dialog.user} onClose={() => setDialog(null)} onDone={values => {
      if (me && dialog.user.id === me.id) setUser({ ...me, fullName: values.fullName, email: values.email, username: values.userName })
      done(`Updated ${values.fullName}.`)
    }} />}
    {dialog?.kind === 'password' && <PasswordDialog user={dialog.user} onClose={() => setDialog(null)} onDone={() => done(`Reset the password for ${dialog.user.fullName}. Send them the new one.`)} />}
    {dialog?.kind === 'status' && <ConfirmDialog
      title={dialog.user.isActive ? `Suspend ${dialog.user.fullName}?` : `Reactivate ${dialog.user.fullName}?`}
      body={dialog.user.isActive ? 'They are signed out and cannot sign in until you reactivate the account. Their tasks, comments and history stay.' : 'They can sign in again with their current password.'}
      confirm={dialog.user.isActive ? 'Suspend account' : 'Reactivate account'} danger={dialog.user.isActive}
      run={() => usersApi.setActive(dialog.user.id, !dialog.user.isActive)} onClose={() => setDialog(null)}
      onDone={() => done(`${dialog.user.isActive ? 'Suspended' : 'Reactivated'} ${dialog.user.fullName}.`)} />}
    {dialog?.kind === 'role' && <ConfirmDialog
      title={dialog.user.systemRole === 'ADMIN' ? `Remove admin role from ${dialog.user.fullName}?` : `Make ${dialog.user.fullName} an admin?`}
      body={dialog.user.systemRole === 'ADMIN' ? 'They keep their project roles but can no longer manage users, skills or every project.' : 'Admins can see and change every project, manage all accounts and review skills.'}
      confirm={dialog.user.systemRole === 'ADMIN' ? 'Remove admin role' : 'Make admin'} danger={dialog.user.systemRole === 'ADMIN'}
      run={() => usersApi.setRole(dialog.user.id, dialog.user.systemRole === 'ADMIN' ? 'USER' : 'ADMIN')} onClose={() => setDialog(null)}
      onDone={() => done(`${dialog.user.fullName} is ${dialog.user.systemRole === 'ADMIN' ? 'no longer an admin' : 'now an admin'}.`)} />}
  </div>
}

function CreateDialog({ onClose, onDone }: { onClose: () => void; onDone: (name: string) => void }) {
  const form = useForm<z.infer<typeof createSchema>>({ resolver: zodResolver(createSchema), defaultValues: { fullName: '', email: '', userName: '', password: '', systemRole: 'USER' satisfies SystemRole } })
  const save = useMutation({ mutationFn: usersApi.create, onSuccess: (_, values) => onDone(values.fullName) })
  const { errors } = form.formState
  return <Modal title="New user" busy={save.isPending} onClose={onClose}>
    <form noValidate onSubmit={form.handleSubmit(values => save.mutate(values))} className="space-y-4">
      <Field label="Full name" error={errors.fullName?.message} {...form.register('fullName')} />
      <Field label="Email" type="email" error={errors.email?.message} {...form.register('email')} />
      <Field label="Username" autoComplete="off" error={errors.userName?.message} {...form.register('userName')} />
      <Field label="Temporary password" autoComplete="off" hint="Shown so you can pass it on. At least 8 characters with upper and lower case, a number and a symbol." error={errors.password?.message} {...form.register('password')} />
      <label className="block text-sm font-medium text-slate-700">System role
        <select {...form.register('systemRole')} className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal">
          <option value="USER">User</option>
          <option value="ADMIN">Admin</option>
        </select>
      </label>
      <Footer busy={save.isPending} error={save.error} label="Create user" onClose={onClose} />
    </form>
  </Modal>
}

function EditDialog({ user, onClose, onDone }: { user: ManagedUser; onClose: () => void; onDone: (values: z.infer<typeof editSchema>) => void }) {
  const form = useForm<z.infer<typeof editSchema>>({ resolver: zodResolver(editSchema), defaultValues: { fullName: user.fullName, email: user.email, userName: user.username } })
  const save = useMutation({ mutationFn: (values: z.infer<typeof editSchema>) => usersApi.update(user.id, values), onSuccess: (_, values) => onDone(values) })
  const { errors } = form.formState
  return <Modal title="Edit details" busy={save.isPending} onClose={onClose}>
    <form noValidate onSubmit={form.handleSubmit(values => save.mutate(values))} className="space-y-4">
      <Field label="Full name" error={errors.fullName?.message} {...form.register('fullName')} />
      <Field label="Email" type="email" hint="Used to sign in." error={errors.email?.message} {...form.register('email')} />
      <Field label="Username" autoComplete="off" error={errors.userName?.message} {...form.register('userName')} />
      <Footer busy={save.isPending} error={save.error} label="Save changes" onClose={onClose} />
    </form>
  </Modal>
}

function PasswordDialog({ user, onClose, onDone }: { user: ManagedUser; onClose: () => void; onDone: () => void }) {
  const form = useForm<z.infer<typeof passwordSchema>>({ resolver: zodResolver(passwordSchema), defaultValues: { password: '' } })
  const save = useMutation({ mutationFn: (values: z.infer<typeof passwordSchema>) => usersApi.resetPassword(user.id, values.password), onSuccess: onDone })
  return <Modal title={`Reset password for ${user.fullName}`} busy={save.isPending} onClose={onClose}>
    <form noValidate onSubmit={form.handleSubmit(values => save.mutate(values))} className="space-y-4">
      <p className="text-sm text-slate-600">Their old password stops working and they are signed out.</p>
      <Field label="New password" autoComplete="off" hint="Shown so you can pass it on. At least 8 characters with upper and lower case, a number and a symbol." error={form.formState.errors.password?.message} {...form.register('password')} />
      <Footer busy={save.isPending} error={save.error} label="Reset password" onClose={onClose} />
    </form>
  </Modal>
}

function ConfirmDialog({ title, body, confirm, danger, run, onClose, onDone }: { title: string; body: string; confirm: string; danger: boolean; run: () => Promise<unknown>; onClose: () => void; onDone: () => void }) {
  const save = useMutation({ mutationFn: run, onSuccess: onDone })
  return <Modal title={title} busy={save.isPending} onClose={onClose}>
    <form onSubmit={e => { e.preventDefault(); save.mutate() }} className="space-y-4">
      <p className="text-sm text-slate-600">{body}</p>
      <Footer busy={save.isPending} error={save.error} label={confirm} danger={danger} onClose={onClose} />
    </form>
  </Modal>
}

function Modal({ title, busy, onClose, children }: { title: string; busy: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} aria-labelledby="user-dialog-title" onCancel={e => { e.preventDefault(); if (!busy) onClose() }} className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl backdrop:bg-slate-950/40">
    <header className="mb-5 flex items-start justify-between gap-3">
      <h2 id="user-dialog-title" className="min-w-0 break-words text-lg font-semibold text-slate-900">{title}</h2>
      <button type="button" disabled={busy} onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-40"><X size={18} /></button>
    </header>
    {children}
  </dialog>
}

function Field({ label, error, hint, ...input }: { label: string; error?: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const describedBy = error || hint ? `user-${input.name}-note` : undefined
  return <div>
    <label className="block text-sm font-medium text-slate-700">{label}
      <input {...input} aria-invalid={!!error} aria-describedby={describedBy} className={`mt-1 h-10 w-full rounded-lg border px-3 text-sm font-normal outline-none focus:border-teal-600 ${error ? 'border-red-400' : 'border-slate-300'}`} />
    </label>
    {describedBy && <p id={describedBy} className={`mt-1 text-xs ${error ? 'text-red-700' : 'text-slate-500'}`}>{error || hint}</p>}
  </div>
}

function Footer({ busy, error, label, danger = false, onClose }: { busy: boolean; error: unknown; label: string; danger?: boolean; onClose: () => void }) {
  return <>
    {!!error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{userError(error)}</p>}
    <div className="flex justify-end gap-2 pt-1">
      <button type="button" disabled={busy} onClick={onClose} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
      <button type="submit" disabled={busy} className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white disabled:opacity-60 ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-teal-700 hover:bg-teal-800'}`}>{busy && <Loader2 size={15} className="animate-spin" />}{label}</button>
    </div>
  </>
}
