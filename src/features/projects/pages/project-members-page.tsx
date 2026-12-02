import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { profileApi, profileError } from '../../profile/profile.api'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  useProjectDetail,
  useDeleteProjectMember,
  useProjectMembers,
} from '../hooks/use-projects'
import { ActionsMenu } from '../../../components/common/actions-menu'
import { AddMemberModal } from '../components/add-member-modal'

export function ProjectMembersPage() {
  const { projectId = '' } = useParams()
  const [openAddModal, setOpenAddModal] = useState(false)

  const { data: membersData, isLoading, isError } = useProjectMembers(projectId)
  const deleteMemberMutation = useDeleteProjectMember(projectId)

  const members = membersData?.data || []
  const project = useProjectDetail(projectId)
  const canManage = project.data?.data.myPermissions?.includes('project.manage_members') ?? false
  const client = useQueryClient()
  const invites = useQuery({ queryKey: ['project-invitations', projectId], queryFn: () => profileApi.pending(projectId), enabled: canManage })
  const revoke = useMutation({ mutationFn: (id: string) => profileApi.revoke(projectId, id), onSuccess: () => { void client.invalidateQueries({ queryKey: ['project-invitations', projectId] }) } })

  async function handleDelete(memberId: string) {
    const confirmed = window.confirm('Are you sure you want to remove this member?')
    if (!confirmed) return

    try {
      await deleteMemberMutation.mutateAsync(memberId)
    } catch {
      window.alert('Unable to remove this member.')
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-4 p-4">
          <h2 className="text-sm font-semibold text-slate-900">Members <span className="ml-1 font-normal text-slate-500">{members.length}</span></h2>
          {canManage && <button onClick={() => setOpenAddModal(true)} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">+ Add member</button>}
        </div>
        {isLoading && <p className="text-slate-500">Loading members...</p>}

        {!isLoading && isError && (
          <p className="text-red-500">Unable to load the members list.</p>
        )}

        {!isLoading && !isError && members.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
            <p className="text-slate-500">No members in this project yet.</p>
          </div>
        )}

        {!isLoading && !isError && members.length > 0 && (
          <div className="">
            <div className="hidden grid-cols-12 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-600 md:grid">
              <div className="col-span-4">Member</div>
              <div className="col-span-2">Role</div>
              <div className="col-span-5">Skills</div>
              <div className="col-span-1 text-right"><span className="sr-only">Actions</span></div>
            </div>

            <div className="divide-y divide-slate-100">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="grid grid-cols-1 gap-3 px-4 py-4 md:grid-cols-12 md:items-center"
                >
                  <div className="flex items-center gap-3 md:col-span-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-600 text-xs font-semibold text-white">{member.user.fullName.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{member.user.fullName}</p>
                      <p className="truncate text-xs text-slate-500">{member.user.email}</p>
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {member.role.name}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1 text-xs text-slate-500 md:col-span-5">
                    {member.user.skills?.length ? member.user.skills.map(skill => <span key={skill.id} className="rounded bg-blue-50 px-2 py-1 text-[11px] text-blue-700">{skill.skillName} {skill.level}</span>) : <span>No skills added</span>}
                  </div>

                  <div className="flex justify-end md:col-span-1">
                    {canManage && <ActionsMenu label={`Actions for ${member.user.fullName}`} actions={[{ label: 'Remove member', danger: true, disabled: deleteMemberMutation.isPending, onClick: () => void handleDelete(member.id) }]} />}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {canManage && <section className="rounded-xl border border-slate-200 bg-white p-4"><h2 className="mb-3 text-sm font-semibold">Pending invitations</h2>
        {invites.isPending ? <p className="text-xs text-slate-500">Loading invitations...</p> : invites.isError ? <p role="alert" className="text-xs text-red-600">Unable to load invitations.</p> : !invites.data?.length ? <p className="text-xs text-slate-500">No pending invitations.</p> : <div className="divide-y divide-slate-100">{invites.data.map(invite => <div key={invite.id} className="flex flex-wrap items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="break-all text-sm">{invite.email}</p><p className="text-xs text-slate-500">{invite.role} / Expires {new Date(invite.expiresAt).toLocaleDateString('en-GB')}</p></div><button type="button" disabled={revoke.isPending} onClick={() => { if (window.confirm('Revoke this invitation?')) revoke.mutate(invite.id) }} className="rounded-lg px-3 py-2 text-xs text-red-600 hover:bg-red-50">Revoke</button></div>)}</div>}
        {revoke.isError && <p role="alert" className="text-xs text-red-600">{profileError(revoke.error)}</p>}
      </section>}
      <AddMemberModal
        projectId={projectId}
        open={openAddModal}
        onClose={() => setOpenAddModal(false)}
      />
    </div>
  )
}
