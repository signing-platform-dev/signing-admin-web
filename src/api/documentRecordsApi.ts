import { ApiRequestError } from "./apiClient";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export type DocumentRecordListItem = {
  recordType: "FormSubmission" | "SignedPdf" | string;
  recordId: string;
  submissionId?: string | null;
  jobId?: string | null;
  externalReference?: string | null;
  title: string;
  formId?: string | null;
  formVersion?: number | null;
  signerName?: string | null;
  fileName?: string | null;
  recordedAtUtc: string;
};

function getAuthHeaders() {
  const headers: Record<string, string> = {};
  const storedUser = localStorage.getItem("signing-admin-user");
  if (!storedUser) return headers;

  try {
    const parsed = JSON.parse(storedUser);
    if (typeof parsed.token === "string") headers.Authorization = `Bearer ${parsed.token}`;
    if (typeof parsed.username === "string") headers["X-Admin-Username"] = parsed.username;
    if (typeof parsed.role === "string") headers["X-Admin-Role"] = parsed.role;
  } catch {
    // Corrupt local storage is handled by the normal unauthenticated API response.
  }

  return headers;
}

export async function getDocumentRecords(): Promise<DocumentRecordListItem[]> {
  const response = await fetch(`${API_BASE_URL}/api/document-records`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new ApiRequestError(response.status, errorText);
  }

  return response.json();
}

export async function getSignedPdfForJob(jobId: string): Promise<Blob> {
  const response = await fetch(`${API_BASE_URL}/api/signing-jobs/${encodeURIComponent(jobId)}/signed-pdf`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new ApiRequestError(response.status, errorText || `Signed PDF request failed: ${response.status}`);
  }

  return response.blob();
}
