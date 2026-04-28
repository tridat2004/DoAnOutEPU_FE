import { Lock } from 'lucide-react'
import { useProjects } from '../../projects/hooks/use-projects'

export function WorkspaceSettingsPage() {
  const { data } = useProjects({ page: 1, limit: 100 })
  const boardCount = data?.meta?.total || data?.data?.length || 0

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-5xl font-semibold tracking-tight text-slate-900">
          Workspace Settings
        </h1>

        <div className="mt-8 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-2xl font-bold text-white">
            T
          </div>

          <div>
            <h2 className="text-3xl font-semibold text-slate-900">
              Trello Workspace
            </h2>
            <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">
              <Lock size={14} />
              <span>Private</span>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <SettingBlock
          title="Workspace Visibility"
          description="Private – This is a private workspace. Only people in the workspace can access or see the workspace."
          action="Change"
        />

        <SettingBlock
          title="Linking Workspace with Slack"
          description="Link Slack and Trello workspaces together to collaborate on projects from Slack."
          action="Add to Slack"
        />

        <div className="rounded-2xl bg-[#f3ebff] p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-lg font-semibold text-slate-900">
                Upgrade to Premium for more settings
              </p>
            </div>
            <button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
              Upgrade
            </button>
          </div>

          <div className="mt-6 space-y-6">
            <SettingBlock
              title="Workspace Member Restrictions"
              description="Anyone can be added to this workspace."
              action="Change"
              muted
            />
            <SettingBlock
              title="Board Creation Policy"
              description={`Currently ${boardCount} boards in workspace. Board creation permissions will be unlocked with upgrade.`}
              action="Change"
              muted
            />
            <SettingBlock
              title="Board Deletion Policy"
              description="This limit is read-only in your current plan."
              action="Change"
              muted
            />
          </div>
        </div>
      </section>
    </div>
  )
}

function SettingBlock({
  title,
  description,
  action,
  muted = false,
}: {
  title: string
  description: string
  action: string
  muted?: boolean
}) {
  return (
    <div className={`border-b border-slate-200 pb-6 ${muted ? 'opacity-80' : ''}`}>
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="max-w-5xl">
          <h3 className="text-2xl font-semibold text-slate-900">{title}</h3>
          <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
        </div>

        <button className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700">
          {action}
        </button>
      </div>
    </div>
  )
}