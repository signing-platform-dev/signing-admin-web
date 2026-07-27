import { Routes, Route } from "react-router";
import RequireAuth from "./auth/RequireAuth";
import RequirePermission from "./auth/RequirePermission";

import AdminLayout from "./layouts/AdminLayout";
import LoginPage from "./pages/LoginPage";

import DashboardPage from "./pages/DashboardPage";
import FormsPage from "./pages/FormsPage";
import CreateFormPage from "./pages/CreateFormPage";
import FormDetailsPage from "./pages/FormDetailsPage";
import EditFormPage from "./pages/EditFormPage";
import CreateFormVersionPage from "./pages/CreateFormVersionPage";
import FormVersionDetailsPage from "./pages/FormVersionDetailsPage";

import SubmissionsPage from "./pages/SubmissionsPage";
import SubmissionDetailsPage from "./pages/SubmissionDetailsPage";

import SigningJobsPage from "./pages/SigningJobsPage";
import SigningJobDetailsPage from "./pages/SigningJobDetailsPage";
import CreateSigningJobPage from "./pages/CreateSigningJobPage";

import DevicesPage from "./pages/DevicesPage";
import SigningAgentsPage from "./pages/SigningAgentsPage";
import UsersPage from "./pages/UsersPage";
import AuditTrailPage from "./pages/AuditTrailPage";
import SystemSettingsPage from "./pages/SystemSettingsPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/"
        element={
          <RequireAuth>
            <AdminLayout />
          </RequireAuth>
        }
      >
        <Route
          index
          element={
            <RequirePermission permission="dashboard.view">
              <DashboardPage />
            </RequirePermission>
          }
        />

        <Route path="forms" element={<FormsPage />} />
        <Route path="forms/create" element={<CreateFormPage />} />
        <Route path="forms/:formId" element={<FormDetailsPage />} />
        <Route path="forms/:formId/edit" element={<EditFormPage />} />
        <Route
          path="forms/:formId/new-version"
          element={<CreateFormVersionPage />}
        />
        <Route
          path="forms/:formId/versions/:version"
          element={<FormVersionDetailsPage />}
        />

        <Route path="submissions" element={<SubmissionsPage />} />
        <Route
          path="submissions/:submissionId"
          element={<SubmissionDetailsPage />}
        />

        <Route path="signing-jobs" element={<SigningJobsPage />} />
        <Route path="signing-jobs/create" element={<CreateSigningJobPage />} />
        <Route path="signing-jobs/:jobId" element={<SigningJobDetailsPage />} />

        <Route
          path="devices"
          element={
            <RequirePermission permission="devices.view">
              <DevicesPage />
            </RequirePermission>
          }
        />
        <Route
          path="signing-agents"
          element={
            <RequirePermission permission="signingAgents.view">
              <SigningAgentsPage />
            </RequirePermission>
          }
        />

        <Route
          path="users"
          element={
            <RequirePermission permission="users.manage">
              <UsersPage />
            </RequirePermission>
          }
        />

        <Route
          path="settings"
          element={
            <RequirePermission permission="settings.view">
              <SystemSettingsPage />
            </RequirePermission>
          }
        />

        <Route
          path="audit-trail"
          element={
            <RequirePermission permission="audit.view">
              <AuditTrailPage />
            </RequirePermission>
          }
        />
      </Route>
    </Routes>
  );
}