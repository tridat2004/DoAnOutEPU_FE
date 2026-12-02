import { Lock } from 'lucide-react'

export function WorkspaceSettingsPage() {
  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          Workspace Settings
        </h1>

        <div className="mt-8 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-2xl font-bold text-white">
            T
          </div>

          <div>
            <h2 className="text-3xl font-semibold text-slate-900">
              TaskPilot Workspace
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
          description="Link Slack and TaskPilot workspaces together to collaborate on projects from Slack."
          action="Add to Slack"
        />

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