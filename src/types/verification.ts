// Verification shapes shared by services, actions and UI (spec features M1 Part 3).

export type VerificationState = "not_main" | "not_started" | "draft" | "pending" | "approved" | "rejected" | "locked";

export type VerificationStatus = {
  state: VerificationState;
  requestId: string | null;
  reasonCode: string | null;
  reasonNote: string | null;
  rejectionCount: number;
};

export type QueueItem = { id: string; userId: string; displayName: string; submittedAt: string };

export type ReviewDetail = {
  id: string;
  userId: string;
  displayName: string;
  birthdate: string | null;
  submittedAt: string | null;
  status: string;
  flaggedDuplicate: boolean;
  hasImages: boolean;
  isOwn: boolean;
};

export type ImageUrls = { frontUrl: string; selfieUrl: string; expiresInSec: number };
