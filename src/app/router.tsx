import { AcceptInvitationPage } from '../features/profile/accept-invitation-page'
import { Navigate, Route, Routes } from 'react-router-dom'
import { LoginPage } from '../features/auth/pages/login-page'
import { ForgotPasswordPage } from '../features/auth/pages/forgot-password-page'
import { ResetPasswordPage } from '../features/auth/pages/reset-password-page'
import { ProtectedRoute } from '../components/common/protected-route'
import { GuestRoute } from '../components/common/guest-route'
import { AppLayout } from '../components/layouts/app-layout'

import { ProjectShellPage } from '../features/projects/pages/project-shell-page'
import { ProjectSummaryPage } from '../features/dashboard/pages/project-summary-page'
import { TasksPage } from '../features/tasks/pages/tasks-page'
import { ProjectBoardPage } from '../features/board/pages/project-board-page'
import { ProjectTimelinePage } from '../features/timeline/pages/project-timeline-page'
import { ProjectMembersPage } from '../features/projects/pages/project-members-page'
import { TaskDetailPage } from '../features/tasks/pages/task-detail-page'
import { TaskTrashPage } from '../features/tasks/pages/task-trash-page'
import { ProjectTrashPage } from '../features/projects/pages/project-trash-page'

import { WorkspaceBoardsPage } from '../features/hub/pages/workspace-boards-page'
import { WorkspaceMembersPage } from '../features/hub/pages/workspace-members-page'
import { ProfileDisplayPage } from '../features/hub/pages/profile-display-page'
import { AdminRoute } from '../components/common/admin-route'
import { UserManagementPage } from '../features/users/pages/user-management-page'
import { SkillCatalogPage } from '../features/skills/pages/skill-catalog-page'
import { ActivityPage } from '../features/hub/pages/activity-page'

export function AppRouter() {
  return (
    <Routes>
      <Route path="/invite" element={<AcceptInvitationPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/" element={<Navigate to="/hub/workspace-boards" replace />} />

      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/hub/home" element={<Navigate to="/hub/workspace-boards" replace />} />
          <Route path="/hub/workspace-boards" element={<WorkspaceBoardsPage />} />
          <Route path="/hub/members" element={<WorkspaceMembersPage />} />
          <Route path="/hub/workspace-settings" element={<Navigate to="/hub/profile-display" replace />} />
          <Route path="/hub/profile-display" element={<ProfileDisplayPage />} />
          <Route path="/hub/activity" element={<AdminRoute><ActivityPage /></AdminRoute>} />
          <Route path="/hub/cards" element={<Navigate to="/hub/profile-display" replace />} />
          <Route path="/hub/labs" element={<Navigate to="/hub/profile-display" replace />} />
          <Route path="/admin/users" element={<AdminRoute><UserManagementPage /></AdminRoute>} />
          <Route path="/admin/skills" element={<AdminRoute><SkillCatalogPage /></AdminRoute>} />
          <Route path="/admin/projects/trash" element={<ProjectTrashPage />} />

          <Route path="/projects/:projectId" element={<ProjectShellPage />}>
            <Route index element={<Navigate to="summary" replace />} />
            <Route path="summary" element={<ProjectSummaryPage />} />
            <Route path="list" element={<TasksPage />} />
            <Route path="board" element={<ProjectBoardPage />} />
            <Route path="timeline" element={<ProjectTimelinePage />} />
            <Route path="members" element={<ProjectMembersPage />} />
            <Route path="trash" element={<TaskTrashPage />} />
            <Route path="tasks/:taskId" element={<TaskDetailPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/hub/workspace-boards" replace />} />
    </Routes>
  )
}
