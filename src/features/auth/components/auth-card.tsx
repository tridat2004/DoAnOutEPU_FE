import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return <main className="flex min-h-dvh items-center justify-center bg-[#edf4f2] p-4">
    <div className="w-full max-w-[440px] rounded-[28px] border border-white/80 bg-white p-7 shadow-[0_28px_90px_rgba(29,66,61,.12)] sm:p-10">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-950">{title}</h1>
      <div className="mt-4">{children}</div>
      <Link to="/login" className="mt-6 inline-block text-sm font-medium text-[#147d6c] hover:underline">Back to sign in</Link>
    </div>
  </main>
}

