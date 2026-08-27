export const KNOWN_SIGNING_JOB_STATUSES = [
  "Pending",
  "InProgress",
  "Completed",
  "Failed",
  "Cancelled",
] as const;

export const TERMINAL_SIGNING_JOB_STATUSES = [
  "Completed",
  "Failed",
  "Cancelled",
] as const;

export const ADMIN_SIGNING_JOB_TRANSITIONS = [
  "InProgress",
  "Failed",
  "Cancelled",
] as const;

export type KnownSigningJobStatus =
  (typeof KNOWN_SIGNING_JOB_STATUSES)[number];

export type AdminSigningJobTransition =
  (typeof ADMIN_SIGNING_JOB_TRANSITIONS)[number];

export type AdminSigningJobStatusRequest = {
  status: AdminSigningJobTransition;
  failureReason: string | null;
};

const pendingTransitions = [
  "InProgress",
  "Failed",
  "Cancelled",
] as const satisfies readonly AdminSigningJobTransition[];

const inProgressTransitions = [
  "Failed",
  "Cancelled",
] as const satisfies readonly AdminSigningJobTransition[];

const noTransitions = [] as const satisfies readonly AdminSigningJobTransition[];

export function isKnownSigningJobStatus(
  status: string
): status is KnownSigningJobStatus {
  return (KNOWN_SIGNING_JOB_STATUSES as readonly string[]).includes(status);
}

export function isTerminalSigningJobStatus(status: string): boolean {
  return (TERMINAL_SIGNING_JOB_STATUSES as readonly string[]).includes(status);
}

export function getLegalAdminTransitions(
  status: string
): readonly AdminSigningJobTransition[] {
  if (status === "Pending") return pendingTransitions;
  if (status === "InProgress") return inProgressTransitions;
  return noTransitions;
}

export function createAdminStatusRequest(
  status: AdminSigningJobTransition,
  failureReason?: string | null
): AdminSigningJobStatusRequest {
  if (
    !(ADMIN_SIGNING_JOB_TRANSITIONS as readonly string[]).includes(status)
  ) {
    throw new Error(
      `The generic administrator endpoint does not permit '${status}'.`
    );
  }

  if (status === "Failed") {
    const normalizedReason = failureReason?.trim() ?? "";
    if (!normalizedReason) {
      throw new Error("A failure reason is required before marking a job Failed.");
    }

    return { status, failureReason: normalizedReason };
  }

  return { status, failureReason: null };
}
