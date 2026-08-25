import type { AdminSigningJobStatusRequest } from "../utils/signingJobTransitions";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export class ApiRequestError extends Error {
  readonly status: number;
  readonly responseBody: string;

  constructor(status: number, responseBody: string) {
    super(responseBody || `Request failed: ${status}`);
    this.name = "ApiRequestError";
    this.status = status;
    this.responseBody = responseBody;
  }
}

export function isApiRequestError(error: unknown): error is ApiRequestError {
  return error instanceof ApiRequestError;
}

function getAuthHeaders(extraHeaders: Record<string, string> = {}) {
  const headers: Record<string, string> = {
    ...extraHeaders,
  };

  const storedUser = localStorage.getItem("signing-admin-user");

  if (!storedUser) {
    return headers;
  }

  try {
    const parsed = JSON.parse(storedUser);

    if (typeof parsed.token === "string") {
      headers["Authorization"] = `Bearer ${parsed.token}`;
    }

    if (typeof parsed.username === "string") {
      headers["X-Admin-Username"] = parsed.username;
    }

    if (typeof parsed.role === "string") {
      headers["X-Admin-Role"] = parsed.role;
    }
  } catch {
    // If local storage is corrupted, we simply do not send auth headers.
  }

  return headers;
}

async function apiRequest<T = unknown>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const existingHeaders = options.headers as Record<string, string> | undefined;

  const response = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers: getAuthHeaders(existingHeaders ?? {}),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new ApiRequestError(response.status, errorText);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// --------------------
// Auth
// --------------------

export async function loginToBackend(
  username: string,
  password: string,
  tenantSlug: string
) {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      username,
      password,
      tenantSlug,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || "Login failed.");
  }

  return response.json();
}

// --------------------
// Forms
// --------------------

export async function getForms(includeArchived = false) {
  return apiRequest(`/api/forms?includeArchived=${includeArchived}`);
}

export async function getFormById(formId: string) {
  return apiRequest(`/api/forms/${formId}`);
}

export async function getFormByIdAndVersion(formId: string, version: number) {
  return apiRequest(`/api/forms/${formId}/versions/${version}`);
}

export async function getFormVersions(formId: string) {
  return apiRequest(`/api/forms/${formId}/versions`);
}

export async function createForm(formDefinition: unknown) {
  return apiRequest(`/api/forms`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(formDefinition),
  });
}

export async function createFormVersion(
  formId: string,
  formDefinition: unknown
) {
  return apiRequest(`/api/forms/${formId}/versions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(formDefinition),
  });
}

export async function archiveForm(formId: string) {
  return apiRequest<void>(`/api/forms/${formId}/archive`, {
    method: "PATCH",
  });
}

export async function restoreForm(formId: string) {
  return apiRequest<void>(`/api/forms/${formId}/restore`, {
    method: "PATCH",
  });
}

// --------------------
// Submissions
// --------------------

export async function getSubmissions() {
  return apiRequest(`/api/form-submissions`);
}

export async function getSubmissionById(submissionId: string) {
  return apiRequest(`/api/form-submissions/${submissionId}`);
}

export async function getSubmissionPdfBlob(submissionId: string) {
  const response = await fetch(
    `${API_BASE_URL}/api/form-submissions/${submissionId}/pdf`,
    { headers: getAuthHeaders() }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `PDF request failed: ${response.status}`);
  }

  return response.blob();
}

// --------------------
// Dashboard
// --------------------

export async function getDashboardSummary() {
  return apiRequest(`/api/admin-dashboard/summary`);
}

// --------------------
// Signing Jobs
// --------------------

export async function getSigningJobs() {
  return apiRequest(`/api/signing-jobs`);
}

export async function getSigningJobById(jobId: string) {
  return apiRequest(`/api/signing-jobs/${jobId}`);
}

export async function createSigningJob(job: unknown) {
  return apiRequest(`/api/signing-jobs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(job),
  });
}

export async function updateSigningJobStatus(
  jobId: string,
  request: AdminSigningJobStatusRequest
) {
  return apiRequest<void>(`/api/signing-jobs/${jobId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });
}

// --------------------
// Admin Users
// --------------------

export async function getAdminUsers() {
  return apiRequest(`/api/admin-users`);
}

export async function createAdminUser(user: unknown) {
  return apiRequest(`/api/admin-users`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(user),
  });
}

export async function resetAdminUserPassword(
  userId: string,
  newPassword: string
) {
  return apiRequest<void>(`/api/admin-users/${userId}/reset-password`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      newPassword,
    }),
  });
}

export async function setAdminUserActiveStatus(
  userId: string,
  isActive: boolean
) {
  const endpoint = isActive ? "activate" : "deactivate";

  return apiRequest<void>(`/api/admin-users/${userId}/${endpoint}`, {
    method: "PATCH",
  });
}

// --------------------
// Devices
// --------------------

export async function getDevices() {
  return apiRequest(`/api/devices`);
}

export async function createDevice(device: unknown) {
  return apiRequest(`/api/devices`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(device),
  });
}

export async function setDeviceActiveStatus(
  deviceId: string,
  isActive: boolean
) {
  const endpoint = isActive ? "activate" : "deactivate";

  return apiRequest<void>(`/api/devices/${deviceId}/${endpoint}`, {
    method: "PATCH",
  });
}

// --------------------
// Audit Logs
// --------------------

export async function getAuditLogs() {
  return apiRequest(`/api/audit-logs?take=500`);
}

// --------------------
// System Settings
// --------------------

export async function getSystemSettings() {
  return apiRequest(`/api/system-settings`);
}

export async function updateSystemSettings(settings: unknown) {
  return apiRequest<void>(`/api/system-settings`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(settings),
  });
}
// --------------------
// Signing Agents
// --------------------
// Note: there is no "ping" call here on purpose. The old Signing Endpoints
// design had the cloud reach out to the machine's Tailscale IP to check
// liveness; agents now poll the cloud instead, so liveness is just
// lastSeenAtUtc updating on its own — nothing for the portal to trigger.

export async function getSigningAgents() {
  return apiRequest(`/api/signing-agents`);
}

export async function createSigningAgent(agent: unknown) {
  return apiRequest(`/api/signing-agents`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(agent),
  });
}

export async function updateSigningAgent(agentId: string, request: unknown) {
  return apiRequest<void>(`/api/signing-agents/${agentId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });
}

export async function rotateSigningAgentKey(agentId: string, newApiKey: string) {
  return apiRequest<void>(`/api/signing-agents/${agentId}/rotate-key`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ newApiKey }),
  });
}

export async function deleteSigningAgent(agentId: string) {
  return apiRequest<void>(`/api/signing-agents/${agentId}`, {
    method: "DELETE",
  });
}
