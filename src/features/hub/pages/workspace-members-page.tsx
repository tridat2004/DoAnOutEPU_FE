import { useMemo, useState } from 'react'
import { useUsers } from '../../projects/hooks/use-projects'

export function WorkspaceMembersPage() {
  const [keyword, setKeyword] = useState('')

  const { data, isLoading, isError } = useUsers(keyword)
  const users = useMemo(() => data?.data || [], [data])

  return (
    <div className="space-y-8">
      <section>
        <div className="flex items-center gap-3">
          <h1 className="text-5xl font-semibold tracking-tight text-slate-900">
            Collaborators
          </h1>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-lg font-semibold text-slate-700">
            {users.length} / 10
          </span>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-xl font-semibold text-slate-900">
            Upgrade to control more permissions
          </h3>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Decide who can send invites, edit workspace settings and more with Premium.
          </p>
          <button className="mt-4 text-sm font-semibold text-blue-700 hover:underline">
            Try Premium free for 14 days
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap gap-6 text-lg">
            <button className="font-semibold text-blue-700">Members ({users.length})</button>
            <button className="text-slate-500">Single Board Guest (1)</button>
            <button className="text-slate-500">Multi Board Guest (0)</button>
            <button className="text-slate-500">Join Requests (0)</button>
          </div>

          <button className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700">
            + Invite workspace members
          </button>
        </div>

        <div className="mt-6 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <p className="max-w-4xl text-sm leading-6 text-slate-600">
            Workspace members can view and join all visible workspace boards and create
            new boards in the workspace.
          </p>

          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Filter by name"
            className="min-w-[280px] rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none"
          />
        </div>

        {isError && (
          <div className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-600">
            Failed to load members list.
          </div>
        )}

        <div className="mt-6 divide-y divide-slate-200">
          {isLoading &&
            Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="grid grid-cols-[1.3fr_1fr_auto] gap-4 py-4">
                <div className="h-10 animate-pulse rounded-xl bg-slate-100" />
                <div className="h-10 animate-pulse rounded-xl bg-slate-100" />
                <div className="h-10 w-48 animate-pulse rounded-xl bg-slate-100" />
              </div>
            ))}

          {!isLoading &&
            users.map((user) => (
              <div
                key={user.id}
                className="grid grid-cols-1 gap-4 py-4 xl:grid-cols-[1.4fr_1fr_auto]"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700">
                    {(user.fullName || user.username).charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <p className="font-semibold text-slate-900">
                      {user.fullName}{' '}
                      <span className="font-normal text-slate-500">@{user.username}</span>
                    </p>
                    <p className="text-sm text-slate-500">{user.email}</p>
                  </div>
                </div>

                <div className="flex items-center text-sm text-slate-500">
                  {user.isActive ? 'Active' : 'Suspended'}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700">
                    Boards (1)
                  </button>
                  <button className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700">
                    Member
                  </button>
                  <button className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700">
                    Remove
                  </button>
                </div>
              </div>
            ))}
        </div>
      </section>
    </div>
  )
}
