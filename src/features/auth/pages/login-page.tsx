import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Waypoints,
} from 'lucide-react'
import { loginApi } from '../api/auth.api'
import { profileError } from '../../profile/profile.api'
import { useAuthStore } from '../store/auth-store'

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

type LoginFormValues = z.infer<typeof loginSchema>

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const setUser = useAuthStore((state) => state.setUser)

  const [serverError, setServerError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  async function onSubmit(values: LoginFormValues) {
    try {
      setServerError('')
      const response = await loginApi(values)
      setUser(response.data) // Cookie is set automatically by the browser

      const redirectTo = (
        location.state as { from?: { pathname?: string } } | null
      )?.from?.pathname
      navigate(redirectTo || '/hub/workspace-boards', { replace: true })
    } catch (error) {
      setServerError(profileError(error, 'Sign in failed. Please try again.'))
    }
  }

  return (
    <main className="relative grid min-h-dvh overflow-hidden bg-[#edf4f2] text-slate-900 lg:grid-cols-[minmax(0,1.05fr)_minmax(420px,0.95fr)]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_12%_12%,rgba(74,181,158,.26),transparent_36%),radial-gradient(ellipse_at_58%_90%,rgba(76,128,180,.17),transparent_38%),linear-gradient(145deg,#e2eeeb_0%,#f4f7f6_52%,#e7eef2_100%)]" />
      <div className="pointer-events-none absolute -left-28 top-[24%] h-80 w-80 rounded-full border border-white/70" />
      <div className="pointer-events-none absolute -left-16 top-[30%] h-56 w-56 rounded-full border border-white/60" />

      <section className="relative z-10 hidden flex-col justify-between px-12 py-10 lg:flex xl:px-20">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-[14px] bg-[#147d6c] text-white shadow-[0_12px_30px_rgba(20,125,108,.24)]">
            <Waypoints size={24} aria-hidden="true" />
          </div>
          <div>
            <p className="text-[15px] font-bold tracking-[0.14em] text-slate-800">TASKPILOT</p>
            <p className="text-xs text-slate-500">Project workspace</p>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[620px] py-10">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.24em] text-[#147d6c]">
            Work moves better together
          </p>
          <h2 className="max-w-xl text-[42px] font-semibold leading-[1.08] tracking-[-0.04em] text-slate-900 xl:text-[48px]">
            Bring every project, task, and teammate into focus.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-6 text-slate-600">
            Plan work, keep your team in sync, and see progress at a glance.
          </p>

          <div className="mt-9 max-w-[540px] rounded-[24px] border border-white/80 bg-white/70 p-3 shadow-[0_24px_70px_rgba(43,72,72,.14)] backdrop-blur-xl">
            <div className="rounded-[17px] border border-slate-200/80 bg-white/95 p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-sm font-semibold text-slate-800">Project overview</p>
                  <p className="mt-1 text-xs text-slate-400">Website redesign</p>
                </div>
                <div className="flex -space-x-2">
                  {[
                    ['AN', 'bg-[#147d6c]'],
                    ['MK', 'bg-[#667db6]'],
                    ['JL', 'bg-[#c59b57]'],
                  ].map(([initials, color]) => (
                    <span
                      key={initials}
                      className={`grid h-8 w-8 place-items-center rounded-full border-2 border-white text-[9px] font-bold text-white ${color}`}
                    >
                      {initials}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-4 grid grid-cols-[1.15fr_.85fr] gap-3">
                <div className="space-y-2 rounded-2xl bg-slate-50/80 p-3">
                  {[
                    ['Finalize dashboard', 'In progress', 'bg-blue-100 text-blue-700'],
                    ['Review user flow', 'Done', 'bg-emerald-100 text-emerald-700'],
                    ['Prepare release', 'Planning', 'bg-amber-100 text-amber-700'],
                  ].map(([task, status, color]) => (
                    <div
                      key={task}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-white px-2.5 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#41b3a0]" />
                        <span className="truncate text-[10px] font-medium text-slate-700">{task}</span>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-1 text-[8px] font-semibold ${color}`}>
                        {status}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-col justify-between rounded-2xl bg-[#173f39] p-3.5 text-white">
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/60">
                      Progress
                    </p>
                    <p className="mt-2 text-3xl font-semibold">72%</p>
                  </div>
                  <div className="mt-4">
                    <div className="h-2 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full w-[72%] rounded-full bg-[#79d0bd]" />
                    </div>
                    <p className="mt-2 text-[9px] text-white/60">18 of 25 tasks completed</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck size={14} className="text-[#147d6c]" />
          Secure workspace access
        </div>
      </section>

      <section className="relative z-10 flex min-h-dvh items-center justify-center bg-white/75 px-4 py-8 sm:px-8 lg:bg-white/80 lg:px-12">
        <div className="w-full max-w-[440px] rounded-[28px] border border-white/80 bg-white/95 p-7 shadow-[0_28px_90px_rgba(29,66,61,.12)] backdrop-blur-xl sm:p-10">
        <div className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#edf7f4] px-3 py-1.5 text-[11px] font-semibold text-[#147d6c]">
            <ShieldCheck size={13} aria-hidden="true" />
            Secure workspace access
          </div>
          <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.035em] text-slate-950 sm:text-[34px]">
            Welcome back
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Sign in to continue to your workspace.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">
                Email address
              </label>
              <div className="relative">
                <Mail
                  size={18}
                  aria-hidden="true"
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                  className="h-[52px] w-full rounded-[14px] border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-900 shadow-[0_2px_8px_rgba(15,23,42,.025)] outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[#147d6c] focus:ring-4 focus:ring-[#147d6c]/10"
                  placeholder="you@example.com"
                  aria-invalid={!!errors.email}
                />
              </div>
              {errors.email && (
                <p className="mt-2 text-xs font-medium text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-semibold text-slate-700">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-medium text-[#147d6c] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <LockKeyhole
                  size={18}
                  aria-hidden="true"
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  {...register('password')}
                  className="h-[52px] w-full rounded-[14px] border border-slate-200 bg-white pl-11 pr-12 text-sm text-slate-900 shadow-[0_2px_8px_rgba(15,23,42,.025)] outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[#147d6c] focus:ring-4 focus:ring-[#147d6c]/10"
                  placeholder="Enter your password"
                  aria-invalid={!!errors.password}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-2 text-xs font-medium text-red-600">{errors.password.message}</p>
              )}
            </div>

            {serverError && (
              <div
                role="alert"
                className="rounded-[14px] border border-red-100 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700"
              >
                {serverError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="group flex h-[54px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#147d6c] px-5 text-sm font-bold text-white shadow-[0_14px_30px_rgba(20,125,108,.22)] transition hover:bg-[#126d60] hover:shadow-[0_16px_34px_rgba(20,125,108,.28)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Signing in...' : 'Sign in'}
              {!isSubmitting && (
                <ArrowRight
                  size={17}
                  className="transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              )}
            </button>
        </form>

        <p className="mt-7 border-t border-slate-100 pt-5 text-center text-xs leading-5 text-slate-400">
          Need access? Use the invitation link sent to your email.
        </p>
        </div>
      </section>
    </main>
  )
}
