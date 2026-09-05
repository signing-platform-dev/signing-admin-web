import type { AdminSigningJobStatusRequest } from "../utils/signingJobTransitions";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const CORRELATION_HEADER = "X-Correlation-ID";
const CORRELATION_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;

function createCorrelationId(): string {
  return globalThis.crypto.randomUUID().replaceAll("-", "");
}

function ensureCorrelationHeader(headers: Record<string, string>): Record<string, string> {
  const existing = headers[CORRELATION_HEADER];
  if (existing && CORRELATION_PATTERN.test(existing)) {
    return headers;
  }

  return {
    ...headers,
    [CORRELATION_HEADER]: createCorrelationId(),
  };
}

function getResponseCorrelationId(response: Response, fallback: string): string {
  const returned = response.headers.get(CORRELATION_HEADER);
  return returned && CORRELATION_PATTERN.test(returned)
    ? returned
    : fallback;
}

export class ApiRequestError extends Error {
  readonly status: number;
  readonly responseBody: string;
  readonly correlationId: string;

  constructor(status: number, responseBody: string, correlationId: string) {
    const detail = responseBody || `Request failed: ${status}`;
    super(`${detail} Support code: ${correlationId}`);
    this.name = "ApiRequestError";
    this.status = status;
    this.responseBody = responseBody;
    this.correlationId = correlationId;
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
  const requestHeaders = ensureCorrelationHeader(
    getAuthHeaders(existingHeaders ?? {})
  );
  const requestCorrelationId = requestHeaders[CORRELATION_HEADER];

  const response = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers: requestHeaders,
  });
  const correlationId = getResponseCorrelationId(response, requestCorrelationId);

  if (!response.ok) {
    const errorText = await response.text();
    throw new ApiRequestError(response.status, errorText, correlationId);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export async function loginToBackend(username: string, password: string, tenantSlug: string) {
  const requestHeaders = ensureCorrelationHeader({ "Content-Type": "application/json" });
  const requestCorrelationId = requestHeaders[CORRELATION_HEADER];
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: requestHeaders,
    body: JSON.stringify({ username, password, tenantSlug }),
  });
  const correlationId = getResponseCorrelationId(response, requestCorrelationId);

  if (!response.ok) {
    const errorText = await response.text();
    throw new ApiRequestError(response.status, errorText || "Login failed.", correlationId);
  }
  return response.json();
}

export async function getForms(includeArchived = false) { return apiRequest(`/api/forms?includeArchived=${includeArchived}`); }
export async function getFormById(formId: string) { return apiRequest(`/api/forms/${formId}`); }
export async function getFormByIdAndVersion(formId: string, version: number) { return apiRequest(`/api/forms/${formId}/versions/${version}`); }
export async function getFormVersions(formId: string) { return apiRequest(`/api/forms/${formId}/versions`); }
export async function createForm(formDefinition: unknown) { return apiRequest(`/api/forms`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formDefinition) }); }
export async function createFormVersion(formId: string, formDefinition: unknown) { return apiRequest(`/api/forms/${formId}/versions`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formDefinition) }); }
export async function archiveForm(formId: string) { return apiRequest<void>(`/api/forms/${formId}/archive`, { method: "PATCH" }); }
export async function restoreForm(formId: string) { return apiRequest<void>(`/api/forms/${formId}/restore`, { method: "PATCH" }); }

export async function getApprovedPdfs(includeArchived = false) {
  return apiRequest(`/api/approved-pdfs?includeArchived=${includeArchived}`);
}
export async function uploadApprovedPdf(title: string, pdf: File) {
  const data = new FormData();
  data.append("Title", title);
  data.append("Pdf", pdf, pdf.name);
  return apiRequest(`/api/approved-pdfs`, { method: "POST", body: data });
}
export async function archiveApprovedPdf(templateId: string) {
  return apiRequest<void>(`/api/approved-pdfs/${templateId}/archive`, { method: "PATCH" });
}
export async function restoreApprovedPdf(templateId: string) {
  return apiRequest<void>(`/api/approved-pdfs/${templateId}/restore`, { method: "PATCH" });
}
export async function getApprovedPdfBlob(templateId: string) {
  const requestHeaders = ensureCorrelationHeader(getAuthHeaders());
  const requestCorrelationId = requestHeaders[CORRELATION_HEADER];
  const response = await fetch(`${API_BASE_URL}/api/approved-pdfs/${templateId}/content`, {
    headers: requestHeaders,
  });
  const correlationId = getResponseCorrelationId(response, requestCorrelationId);

  if (!response.ok) {
    const errorText = await response.text();
    throw new ApiRequestError(
      response.status,
      errorText || `Approved PDF request failed: ${response.status}`,
      correlationId
    );
  }
  return response.blob();
}

export async function getSubmissions() { return apiRequest(`/api/submission-directory`); }
export async function getSubmissionById(submissionId: string) { return apiRequest(`/api/submission-directory/${submissionId}`); }
export async function getSubmissionPdfBlob(submissionId: string) {
  const requestHeaders = ensureCorrelationHeader(getAuthHeaders());
  const requestCorrelationId = requestHeaders[CORRELATION_HEADER];
  const response = await fetch(`${API_BASE_URL}/api/form-submissions/${submissionId}/pdf`, {
    headers: requestHeaders,
  });
  const correlationId = getResponseCorrelationId(response, requestCorrelationId);

  if (!response.ok) {
    const errorText = await response.text();
    throw new ApiRequestError(
      response.status,
      errorText || `PDF request failed: ${response.status}`,
      correlationId
    );
  }
  return response.blob();
}

export async function getDashboardSummary() { return apiRequest(`/api/admin-dashboard/summary`); }

export async function getSigningJobs() { return apiRequest(`/api/signing-jobs`); }
export async function getSigningJobById(jobId: string) { return apiRequest(`/api/signing-jobs/${jobId}`); }
export async function createSigningJob(job: unknown) { return apiRequest(`/api/signing-jobs`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(job) }); }
export async function updateSigningJobStatus(jobId: string, request: AdminSigningJobStatusRequest) {
  return apiRequest<void>(`/api/signing-jobs/${jobId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
}

export async function getAdminUsers() { return apiRequest(`/api/admin-users`); }
export async function createAdminUser(user: unknown) { return apiRequest(`/api/admin-users`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(user) }); }
export async function resetAdminUserPassword(userId: string, newPassword: string) { return apiRequest<void>(`/api/admin-users/${userId}/reset-password`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ newPassword }) }); }
export async function setAdminUserActiveStatus(userId: string, isActive: boolean) { const endpoint = isActive ? "activate" : "deactivate"; return apiRequest<void>(`/api/admin-users/${userId}/${endpoint}`, { method: "PATCH" }); }

export async function getDevices() { return apiRequest(`/api/devices`); }
export async function createDevice(device: unknown) { return apiRequest(`/api/devices`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(device) }); }
export async function setDeviceActiveStatus(deviceId: string, isActive: boolean) { const endpoint = isActive ? "activate" : "deactivate"; return apiRequest<void>(`/api/devices/${deviceId}/${endpoint}`, { method: "PATCH" }); }

export async function getAuditLogs() { return apiRequest(`/api/audit-logs?take=500`); }

export async function getSystemSettings() { return apiRequest(`/api/system-settings`); }
export async function updateSystemSettings(settings: unknown) { return apiRequest<void>(`/api/system-settings`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) }); }

// There is intentionally no browser-initiated liveness ping. Signing agents poll the Cloud;
// the portal presents lastSeenAtUtc as recent activity rather than a live connection test.
export async function getSigningAgents() { return apiRequest(`/api/signing-agents`); }
export async function createSigningAgent(agent: unknown) { return apiRequest(`/api/signing-agents`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(agent) }); }
export async function updateSigningAgent(agentId: string, request: unknown) { return apiRequest<void>(`/api/signing-agents/${agentId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request) }); }
export async function rotateSigningAgentKey(agentId: string, newApiKey: string) { return apiRequest<void>(`/api/signing-agents/${agentId}/rotate-key`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ newApiKey }) }); }
export async function deleteSigningAgent(agentId: string) { return apiRequest<void>(`/api/signing-agents/${agentId}`, { method: "DELETE" }); }
