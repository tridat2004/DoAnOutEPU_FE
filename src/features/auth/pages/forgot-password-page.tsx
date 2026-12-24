import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { FormField } from '../../../components/common/form-dialog'
import { profileError } from '../../profile/profile.api'
import { forgotPasswordApi } from '../api/auth.api'
import { AuthCard } from '../components/auth-card'
import { SubmitButton } from '../components/submit-button'

const schema = z.object({ email: z.string().min(1, 'Email is required').email('Invalid email address') })
type Values = z.infer<typeof schema>

export function ForgotPasswordPage() {
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '' } })
  const send = useMutation({ mutationFn: (values: Values) => forgotPasswordApi(values.email) })

  if (send.isSuccess) return <AuthCard title="Check your email">
    <p role="status" className="text-sm leading-6 text-slate-600">If an account exists for <strong>{send.variables.email}</strong>, we sent a link to choose a new password. It expires in 30 minutes. Check the spam folder if you do not see it.</p>
  </AuthCard>

  return <AuthCard title="Forgot your password?">
    <form noValidate onSubmit={form.handleSubmit(values => send.mutate(values))} className="space-y-4">
      <p className="text-sm leading-6 text-slate-600">Enter your account email and we will send you a link to choose a new one.</p>
      <FormField label="Email address" type="email" autoComplete="email" error={form.formState.errors.email?.message} {...form.register('email')} />
      {send.isError && <p role="alert" className="text-sm text-red-700">{profileError(send.error, 'Unable to send the email. Please try again.')}</p>}
      <SubmitButton busy={send.isPending} label="Send reset link" />
    </form>
  </AuthCard>
}
