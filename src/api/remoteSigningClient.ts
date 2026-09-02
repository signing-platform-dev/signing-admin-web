import { ApiRequestError } from "./apiClient";
import type { CreateRemoteSigningInvitationResponse } from "./remoteSigningTypes";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

function getAuthHeaders() {
  const storedUser = localStorage.getItem("signing-admin-user");
  if (!storedUser) return {};

  try {
    const parsed = JSON.parse(storedUser);
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (typeof parsed.token === "string") headers.Authorization = `Bearer ${parsed.token}`;
    if (typeof parsed.username === "string") headers["X-Admin-Username"] = parsed.username;
    if (typeof parsed.role === "string") headers["X-Admin-Role"] = parsed.role;
    return headers;
  } catch {
    return { "Content-Type": "application/json" };
  }
}

export async function createRemoteSigningInvitation(
  jobId: string,
  recipientEmail: string,
  expiresInMinutes = 60,
): Promise<CreateRemoteSigningInvitationResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/signing-jobs/${encodeURIComponent(jobId)}/remote-invitations`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ recipientEmail, expiresInMinutes }),
    },
  );

  if (!response.ok) {
    const body = await response.text();
    throw new ApiRequestError(response.status, body);
  }

  return response.json();
}
