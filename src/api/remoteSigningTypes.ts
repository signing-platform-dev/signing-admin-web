export type CreateRemoteSigningInvitationResponse = {
  invitationId: string;
  jobId: string;
  expiresAtUtc: string;
  requiresOtp: boolean;
  invitationToken: string;
  signingUrl: string | null;
  recipientHint: string;
};
