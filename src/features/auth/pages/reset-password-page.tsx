import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router-dom'
import { z } from 'zod'
import { FormField } from '../../../components/common/form-dialog'
import { apiErrorCode, profileError } from '../../profile/profile.api'
import { resetPasswordApi } from '../api/auth.api'
import { AuthCard } from '../components/auth-card'
import { SubmitButton } from '../components/submit-button'
import { PASSWORD_HINT, newPassword } from '../password-rule'
import { useAuthStore } from '../store/auth-store'

const schema = z.object({ newPassword, confirm: z.string().min(1, 'Enter the new password again') })
  .refine(v => v.confirm === v.newPassword, { path: ['confirm'], message: 'The two passwords do not match' })
type Values = z.infer<typeof schema>

export function ResetPasswordPage() {
  const token = new URLSearchParams(useLocation().hash.slice(1)).get('token') ?? ''
  const clearAuth = useAuthStore(s => s.clearAuth)
  const client = useQueryClient()
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { newPassword: '', confirm: '' } })
  const save = useMutation({
    mutationFn: (values: Values) => resetPasswordApi({ token, newPassword: values.newPassword }),
    onSuccess: () => { clearAuth(); client.clear() }, // the reset ended every session, including one in this browser
  })
  const { errors } = form.formState

  if (save.isSuccess) return <AuthCard title="Password changed">
    <p role="status" className="text-sm leading-6 text-slate-600">Sign in with your new password. All your devices have been signed out.</p>
  </AuthCard>

  if (!/^[a-f0-9]{64}$/.test(token) || apiErrorCode(save.error) === 'PASSWORD_RESET_INVALID') return <AuthCard title="This link does not work">
    <p role="alert" className="text-sm leading-6 text-slate-600">It may have expired or already been used. <Link to="/forgot-password" className="font-medium text-[#147d6c] hover:underline">Ask for a new link</Link>.</p>
  </AuthCard>

  return <AuthCard title="Choose a new password">
    <form noValidate onSubmit={form.handleSubmit(values => save.mutate(values))} className="space-y-4">
      <FormField label="New password" type="password" autoComplete="new-password" hint={PASSWORD_HINT} error={errors.newPassword?.message} {...form.register('newPassword')} />
      <FormField label="Repeat new password" type="password" autoComplete="new-password" error={errors.confirm?.message} {...form.register('confirm')} />
      {save.isError && <p role="alert" className="text-sm text-red-700">{profileError(save.error)}</p>}
      <SubmitButton busy={save.isPending} label="Change password" />
    </form>
  </AuthCard>
}
