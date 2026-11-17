import { useAuthStore } from '../../auth/store/auth-store'

export function ProfileDisplayPage() {
  const user = useAuthStore((state) => state.user)

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <section>
        <h1 className="text-5xl font-semibold tracking-tight text-slate-900">
          Profile & Display
        </h1>
      </section>

      <section className="overflow-hidden rounded-2xl bg-[#f3ebff]">
        <div className="h-28 bg-gradient-to-r from-purple-100 via-violet-100 to-pink-100" />
      </section>

      <section className="rounded-2xl bg-[#f4f1fb] p-6">
        <h2 className="text-3xl font-semibold text-slate-900">
          Manage your personal information
        </h2>
        <p className="mt-4 text-sm leading-6 text-slate-600">
          This is a Trello-style personal profile interface. Currently displaying data from your account, pending API integration for profile updates.
        </p>
      </section>

      <section className="space-y-6">
        <div>
          <h3 className="text-3xl font-semibold text-slate-900">About</h3>
          <p className="mt-3 text-sm text-slate-500">
            Required fields are marked with an asterisk *
          </p>
        </div>

        <ProfileField
          label="Username *"
          value={user?.username || ''}
          helper="Always public. Visible to anyone on the Internet."
        />

        <ProfileTextarea
          label="Bio"
          value=""
          helper="Always public. Visible to anyone on the Internet."
        />
      </section>
    </div>
  )
}

function ProfileField({
  label,
  value,
  helper,
}: {
  label: string
  value: string
  helper: string
}) {
  return (
    <div className="space-y-3">
      <label className="block text-lg font-semibold text-slate-900">{label}</label>
      <input
        defaultValue={value}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none"
      />
      <p className="text-sm text-slate-500">{helper}</p>
    </div>
  )
}

function ProfileTextarea({
  label,
  value,
  helper,
}: {
  label: string
  value: string
  helper: string
}) {
  return (
    <div className="space-y-3">
      <label className="block text-lg font-semibold text-slate-900">{label}</label>
      <textarea
        defaultValue={value}
        rows={4}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none"
      />
      <p className="text-sm text-slate-500">{helper}</p>
    </div>
  )
}
