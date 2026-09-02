// These are shared TypeScript types for the admin portal.
// Keeping them in one file prevents us from repeating the same types in many pages.

export type FieldType =
  | "text"
  | "number"
  | "date"
  | "multiline"
  | "select"
  | "signature";

export type FormField = {
  id: string;
  label: string;
  type: FieldType | string;
  required: boolean;
  options: string[];
};

export type FormListItem = {
  formId: string;
  title: string;
  version: number;
  isActive: boolean;
  isArchived: boolean;
  totalVersions: number;
  updatedAtUtc: string;
};

export type FormDetails = {
  formId: string;
  title: string;
  version: number;
  isActive: boolean;
  isArchived: boolean;
  fields: FormField[];
};

export type SubmissionListItem = {
  id: number;
  submissionId: string;
  formId: string;
  formVersion: number;
  signerName?: string | null;
  submittedAtUtc: string;
};

export type SubmissionDetails = {
  id: number;
  submissionId: string;
  formId: string;
  formVersion: number;
  answersJson: string;
  signerName?: string | null;
  submittedAtUtc: string;
};

export type AnswerDisplayRow = {
  fieldId: string;
  label: string;
  type: string;
  valueText: string;
  isUnknownField: boolean;
};

export type SigningJobStatus =
  | "Pending"
  | "InProgress"
  | "Completed"
  | "Failed"
  | "Cancelled";

export type SigningJobListItem = {
  jobId: string;
  externalReference?: string | null;
  formId: string;
  formVersion?: number | null;
  title: string;
  customerName?: string | null;
  status: SigningJobStatus | string;
  createdAtUtc: string;
  updatedAtUtc: string;
};

export type SigningJobDetails = SigningJobListItem & {
  originalFileName?: string | null;
  signedFileName?: string | null;
  submissionId?: string | null;
  failureReason?: string | null;
  pickedUpAtUtc?: string | null;
  completedAtUtc?: string | null;
};

export type RecentSubmission = {
  submissionId: string;
  formId: string;
  formVersion: number;
  submittedAtUtc: string;
};

export type RecentSigningJob = {
  jobId: string;
  title: string;
  formId: string;
  customerName?: string | null;
  status: SigningJobStatus | string;
  updatedAtUtc: string;
};

export type SigningActivityPoint = {
  date: string;
  created: number;
  completed: number;
};

export type QueueAgeBucket = {
  bucket: string;
  count: number;
};

export type TurnaroundMetrics = {
  medianMinutes?: number | null;
  p90Minutes?: number | null;
  sampleSize: number;
};

export type TopFormUsage = {
  formId: string;
  title: string;
  jobCount: number;
};

export type FailureTrendPoint = {
  date: string;
  failed: number;
};

export type FailureReasonCount = {
  reason: string;
  count: number;
};

export type AdminDashboardSummary = {
  totalForms: number;
  totalSubmissions: number;
  totalSigningJobs: number;
  pendingSigningJobs: number;
  inProgressSigningJobs: number;
  completedSigningJobs: number;
  failedSigningJobs: number;
  cancelledSigningJobs: number;
  signingActivity: SigningActivityPoint[];
  queueAging: QueueAgeBucket[];
  turnaround: TurnaroundMetrics;
  topForms: TopFormUsage[];
  failureTrend: FailureTrendPoint[];
  failureReasons: FailureReasonCount[];
  recentSubmissions: RecentSubmission[];
  recentSigningJobs: RecentSigningJob[];
};

export type FormVersionListItem = {
  formId: string;
  version: number;
  title: string;
  isActive: boolean;
  isArchived: boolean;
  createdAtUtc: string;
  updatedAtUtc: string;
};

export type AdminPortalUser = {
  userId: string;
  username: string;
  displayName: string;
  role: "Admin" | "Reviewer" | "Auditor" | "FieldOfficer" | string;
  isActive: boolean;
  createdAtUtc: string;
  updatedAtUtc: string;
};

export type CreateAdminUserRequest = {
  username: string;
  displayName: string;
  role: "Admin" | "Reviewer" | "Auditor" | "FieldOfficer";
  isActive: boolean;
};

export type DeviceListItem = {
  deviceId: string;
  deviceCode: string;
  deviceName: string;
  deviceType: string;
  assignedBranch?: string | null;
  appVersion?: string | null;
  lastSeenAtUtc?: string | null;
  isActive: boolean;
  createdAtUtc: string;
  updatedAtUtc: string;
};

export type CreateDeviceRequest = {
  deviceCode: string;
  deviceName: string;
  deviceType: string;
  assignedBranch?: string | null;
  appVersion?: string | null;
  notes?: string | null;
  isActive: boolean;
};

export type AuditLogListItem = {
  auditLogId: string;
  actorUsername: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
  createdAtUtc: string;
};

export type SystemSettings = {
  companyName: string;
  companyLogoUrl?: string | null;
  defaultBranch?: string | null;
  supportEmail?: string | null;
  erpCallbackUrl?: string | null;
  certificateMode: string;
  signingPolicy: string;
  allowDeviceHeartbeat: boolean;
  notes?: string | null;
  updatedAtUtc: string;
};

export type UpdateSystemSettingsRequest = {
  companyName: string;
  companyLogoUrl?: string | null;
  defaultBranch?: string | null;
  supportEmail?: string | null;
  erpCallbackUrl?: string | null;
  certificateMode: string;
  signingPolicy: string;
  allowDeviceHeartbeat: boolean;
  notes?: string | null;
};

export type SigningAgentListItem = {
  agentId: string;
  agentName: string;
  isActive: boolean;
  lastSeenAtUtc?: string | null;
  createdAtUtc: string;
};

export type RegisterSigningAgentRequest = {
  agentName: string;
  apiKey: string;
};

export type UpdateSigningAgentRequest = {
  agentName: string;
  isActive: boolean;
};
