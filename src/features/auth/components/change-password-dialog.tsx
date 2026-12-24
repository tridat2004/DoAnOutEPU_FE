import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { FormDialog, FormDialogActions, FormField } from '../../../components/common/form-dialog'
import { apiErrorCode, profileError } from '../../profile/profile.api'
import { changePasswordApi } from '../api/auth.api'
import { PASSWORD_HINT, newPassword } from '../password-rule'

const schema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword,
  confirm: z.string().min(1, 'Enter the new password again'),
}).refine(v => v.confirm === v.newPassword, { path: ['confirm'], message: 'The two passwords do not match' })
type Values = z.infer<typeof schema>

const MESSAGES: Record<string, string> = {
  CURRENT_PASSWORD_INCORRECT: 'Your current password is not correct.',
  PASSWORD_UNCHANGED: 'Choose a password different from the current one.',
  TOO_MANY_LOGIN_ATTEMPTS: 'Too many wrong attempts. Try again in 15 minutes.',
}

export function ChangePasswordDialog({ onClose }: { onClose: () => void }) {
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { currentPassword: '', newPassword: '', confirm: '' } })
  const save = useMutation({ mutationFn: (values: Values) => changePasswordApi({ currentPassword: values.currentPassword, newPassword: values.newPassword }) })
  const { errors } = form.formState

  if (save.isSuccess) return <FormDialog title="Password changed" busy={false} onClose={onClose}>
    <p role="status" className="text-sm text-slate-600">Use the new password next time you sign in. Your other devices have been signed out.</p>
    <div className="mt-5 flex justify-end"><button type="button" autoFocus onClick={onClose} className="h-10 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800">Done</button></div>
  </FormDialog>

  return <FormDialog title="Change password" busy={save.isPending} onClose={onClose}>
    <form noValidate onSubmit={form.handleSubmit(values => save.mutate(values))} className="space-y-4">
      <FormField label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...form.register('currentPassword')} />
      <FormField label="New password" type="password" autoComplete="new-password" hint={PASSWORD_HINT} error={errors.newPassword?.message} {...form.register('newPassword')} />
      <FormField label="Repeat new password" type="password" autoComplete="new-password" error={errors.confirm?.message} {...form.register('confirm')} />
      <FormDialogActions busy={save.isPending} error={save.error ? MESSAGES[apiErrorCode(save.error) ?? ''] ?? profileError(save.error) : undefined} label="Change password" onClose={onClose} />
    </form>
  </FormDialog>
}
