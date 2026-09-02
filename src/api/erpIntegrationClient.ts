const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

export type ErpIntegrationConsole = {
  tenantName: string;
  tenantSlug: string;
  callbackUrl?: string | null;
  credential: {
    configured: boolean;
    active: boolean;
    keyPrefix?: string | null;
    createdAtUtc?: string | null;
    rotatedAtUtc?: string | null;
    lastUsedAtUtc?: string | null;
  };
  connector: {
    apiBasePath: string;
    credentialHeader: string;
    connectionTestPath: string;
    formJobsPath: string;
    pdfJobsPath: string;
    formRemoteInvitationsPath?: string;
    pdfRemoteInvitationsPath?: string;
  };
};

export type ErpConnectionTestResult = {
  ok: boolean;
  tenantSlug: string;
  timestampUtc: string;
  message: string;
};

export type ErpRemoteSigningJobKind = "DynamicForm" | "PdfDocument";

export type ErpRemoteSigningInvitation = {
  invitationId: string;
  jobId: string;
  externalReference: string;
  expiresAtUtc: string;
  requiresOtp: boolean;
  signingUrl?: string | null;
  recipientHint: string;
};

function readAdminToken() {
  const stored = window.localStorage.getItem("signing-admin-user");
  if (!stored) return null;
  try {
    const parsed = JSON.parse(stored) as { token?: unknown };
    return typeof parsed.token === "string" ? parsed.token : null;
  } catch {
    return null;
  }
}

async function readError(response: Response) {
  const text = await response.text();
  return text || `Request failed: ${response.status}`;
}

export function getConnectorApiBaseUrl() {
  if (!API_BASE_URL) return window.location.origin;
  if (/^https?:\/\//i.test(API_BASE_URL)) return API_BASE_URL.replace(/\/$/, "");
  return `${window.location.origin}${API_BASE_URL.startsWith("/") ? "" : "/"}${API_BASE_URL}`.replace(/\/$/, "");
}

export async function getErpIntegrationConsole(): Promise<ErpIntegrationConsole> {
  const token = readAdminToken();
  const response = await fetch(`${API_BASE_URL}/api/erp-integration`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function testErpCredential(
  tenantSlug: string,
  apiKey: string,
): Promise<ErpConnectionTestResult> {
  const response = await fetch(
    `${API_BASE_URL}/api/erp/${encodeURIComponent(tenantSlug)}/connection-test`,
    {
      headers: { "X-ERP-API-Key": apiKey },
      cache: "no-store",
    },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function createErpRemoteSigningInvitation(
  tenantSlug: string,
  jobKind: ErpRemoteSigningJobKind,
  externalReference: string,
  apiKey: string,
  recipientEmail: string,
  expiresInMinutes: number,
): Promise<ErpRemoteSigningInvitation> {
  const jobPath = jobKind === "PdfDocument" ? "pdf-signing-jobs" : "signing-jobs";
  const response = await fetch(
    `${API_BASE_URL}/api/erp/${encodeURIComponent(tenantSlug)}/${jobPath}/${encodeURIComponent(externalReference)}/remote-invitations`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-ERP-API-Key": apiKey,
      },
      cache: "no-store",
      body: JSON.stringify({ recipientEmail, expiresInMinutes }),
    },
  );

  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}
