import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { LoginPage } from '../features/auth/pages/login-page'
import { ProtectedRoute } from '../components/common/protected-route'
import { GuestRoute } from '../components/common/guest-route'
import { AppLayout } from '../components/layouts/app-layout'

import { AdminRoute } from '../components/common/admin-route'

// Each page is its own chunk, so opening the app does not download every screen.
const AcceptInvitationPage = lazy(() => import('../features/profile/accept-invitation-page').then((m) => ({ default: m.AcceptInvitationPage })))
const ForgotPasswordPage = lazy(() => import('../features/auth/pages/forgot-password-page').then((m) => ({ default: m.ForgotPasswordPage })))
const ResetPasswordPage = lazy(() => import('../features/auth/pages/reset-password-page').then((m) => ({ default: m.ResetPasswordPage })))
const ProjectShellPage = lazy(() => import('../features/projects/pages/project-shell-page').then((m) => ({ default: m.ProjectShellPage })))
const ProjectSummaryPage = lazy(() => import('../features/dashboard/pages/project-summary-page').then((m) => ({ default: m.ProjectSummaryPage })))
const TasksPage = lazy(() => import('../features/tasks/pages/tasks-page').then((m) => ({ default: m.TasksPage })))
const ProjectBoardPage = lazy(() => import('../features/board/pages/project-board-page').then((m) => ({ default: m.ProjectBoardPage })))
const ProjectTimelinePage = lazy(() => import('../features/timeline/pages/project-timeline-page').then((m) => ({ default: m.ProjectTimelinePage })))
const ProjectMembersPage = lazy(() => import('../features/projects/pages/project-members-page').then((m) => ({ default: m.ProjectMembersPage })))
const TaskTrashPage = lazy(() => import('../features/tasks/pages/task-trash-page').then((m) => ({ default: m.TaskTrashPage })))
const ProjectTrashPage = lazy(() => import('../features/projects/pages/project-trash-page').then((m) => ({ default: m.ProjectTrashPage })))
const WorkspaceBoardsPage = lazy(() => import('../features/hub/pages/workspace-boards-page').then((m) => ({ default: m.WorkspaceBoardsPage })))
const WorkspaceMembersPage = lazy(() => import('../features/hub/pages/workspace-members-page').then((m) => ({ default: m.WorkspaceMembersPage })))
const ProfileDisplayPage = lazy(() => import('../features/hub/pages/profile-display-page').then((m) => ({ default: m.ProfileDisplayPage })))
const UserManagementPage = lazy(() => import('../features/users/pages/user-management-page').then((m) => ({ default: m.UserManagementPage })))
const SkillCatalogPage = lazy(() => import('../features/skills/pages/skill-catalog-page').then((m) => ({ default: m.SkillCatalogPage })))
const ActivityPage = lazy(() => import('../features/hub/pages/activity-page').then((m) => ({ default: m.ActivityPage })))

/** Links to a task (notifications use them) open it on its project's board. */
function OpenTaskOnBoard() {
  const { projectId, taskId } = useParams()
  return <Navigate to={`/projects/${projectId}/board?task=${taskId}`} replace />
}

export function AppRouter() {
  return (
    <Suspense fallback={<div role="status" className="p-6 text-sm text-slate-500">Loading...</div>}>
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
              <Route path="tasks/:taskId" element={<OpenTaskOnBoard />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/hub/workspace-boards" replace />} />
      </Routes>
    </Suspense>
  )
}
