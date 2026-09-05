import { ApiRequestError } from "./apiClient";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const CORRELATION_HEADER = "X-Correlation-ID";
const CORRELATION_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;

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
  if (storedUser) {
    try {
      const parsed = JSON.parse(storedUser);
      if (typeof parsed.token === "string") headers.Authorization = `Bearer ${parsed.token}`;
      if (typeof parsed.username === "string") headers["X-Admin-Username"] = parsed.username;
      if (typeof parsed.role === "string") headers["X-Admin-Role"] = parsed.role;
    } catch {
      // Corrupt local storage is handled by the normal unauthenticated API response.
    }
  }

  headers[CORRELATION_HEADER] = globalThis.crypto.randomUUID().replaceAll("-", "");
  return headers;
}

function responseCorrelationId(response: Response, fallback: string) {
  const returned = response.headers.get(CORRELATION_HEADER);
  return returned && CORRELATION_PATTERN.test(returned) ? returned : fallback;
}

export async function getDocumentRecords(): Promise<DocumentRecordListItem[]> {
  const headers = getAuthHeaders();
  const requestCorrelationId = headers[CORRELATION_HEADER];
  const response = await fetch(`${API_BASE_URL}/api/document-records`, { headers });

  if (!response.ok) {
    const errorText = await response.text();
    throw new ApiRequestError(
      response.status,
      errorText,
      responseCorrelationId(response, requestCorrelationId),
    );
  }

  return response.json();
}

export async function getSignedPdfForJob(jobId: string): Promise<Blob> {
  const headers = getAuthHeaders();
  const requestCorrelationId = headers[CORRELATION_HEADER];
  const response = await fetch(`${API_BASE_URL}/api/signing-jobs/${encodeURIComponent(jobId)}/signed-pdf`, {
    headers,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new ApiRequestError(
      response.status,
      errorText || `Signed PDF request failed: ${response.status}`,
      responseCorrelationId(response, requestCorrelationId),
    );
  }

  return response.blob();
}
