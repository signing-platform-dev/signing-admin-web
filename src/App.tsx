import { Routes, Route } from "react-router";
import RequireAuth from "./auth/RequireAuth";
import RequirePermission from "./auth/RequirePermission";

import AdminLayout from "./layouts/AdminLayout";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import FormsPage from "./pages/FormsPage";
import ApprovedPdfsPage from "./pages/ApprovedPdfsPage";
import CreateFormPage from "./pages/CreateFormPage";
import FormDetailsPage from "./pages/FormDetailsPage";
import CreateFormVersionPage from "./pages/CreateFormVersionPage";
import FormVersionDetailsPage from "./pages/FormVersionDetailsPage";
import SubmissionsPage from "./pages/SubmissionsPage";
import SubmissionDetailsPage from "./pages/SubmissionDetailsPage";
import SigningJobsPage from "./pages/SigningJobsPage";
import SigningJobDetailsPage from "./pages/SigningJobDetailsPage";
import CreateSigningJobPage from "./pages/CreateSigningJobPage";
import SigningAgentsPage from "./pages/SigningAgentsPage";
import UsersPage from "./pages/UsersPage";
import AuditTrailPage from "./pages/AuditTrailPage";
import SystemSettingsPage from "./pages/SystemSettingsPage";
import ErpIntegrationPage from "./pages/ErpIntegrationPage";
import NotFoundPage from "./pages/NotFoundPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<RequireAuth><AdminLayout /></RequireAuth>}>
        <Route index element={<RequirePermission permission="dashboard.view"><DashboardPage /></RequirePermission>} />

        <Route path="forms" element={<RequirePermission permission="forms.view"><FormsPage /></RequirePermission>} />
        <Route path="forms/approved-pdfs" element={<RequirePermission permission="forms.view"><ApprovedPdfsPage /></RequirePermission>} />
        <Route path="forms/create" element={<RequirePermission permission="forms.manage"><CreateFormPage /></RequirePermission>} />
        <Route path="forms/:formId" element={<RequirePermission permission="forms.view"><FormDetailsPage /></RequirePermission>} />
        <Route path="forms/:formId/new-version" element={<RequirePermission permission="forms.manage"><CreateFormVersionPage /></RequirePermission>} />
        <Route path="forms/:formId/versions/:version" element={<RequirePermission permission="forms.view"><FormVersionDetailsPage /></RequirePermission>} />

        <Route path="submissions" element={<RequirePermission permission="submissions.view"><SubmissionsPage /></RequirePermission>} />
        <Route path="submissions/:submissionId" element={<RequirePermission permission="submissions.view"><SubmissionDetailsPage /></RequirePermission>} />

        <Route path="signing-jobs" element={<RequirePermission permission="signingJobs.view"><SigningJobsPage /></RequirePermission>} />
        <Route path="signing-jobs/create" element={<RequirePermission permission="signingJobs.manage"><CreateSigningJobPage /></RequirePermission>} />
        <Route path="signing-jobs/:jobId" element={<RequirePermission permission="signingJobs.view"><SigningJobDetailsPage /></RequirePermission>} />

        <Route path="signing-agents" element={<RequirePermission permission="signingAgents.view"><SigningAgentsPage /></RequirePermission>} />
        <Route path="integrations/erp" element={<RequirePermission permission="settings.manage"><ErpIntegrationPage /></RequirePermission>} />
        <Route path="users" element={<RequirePermission permission="users.manage"><UsersPage /></RequirePermission>} />
        <Route path="settings" element={<RequirePermission permission="settings.view"><SystemSettingsPage /></RequirePermission>} />
        <Route path="audit-trail" element={<RequirePermission permission="audit.view"><AuditTrailPage /></RequirePermission>} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
