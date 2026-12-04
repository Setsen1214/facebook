import type { AuthorSummary } from "./post";

// Notification shapes (spec features M2, AC-M2-17).

export const NOTIFICATION_TYPES = [
  "follow", "like", "comment", "reply", "mention", "message", "repost",
  "verification", "report_outcome", "deal", "review", "system",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export type Notification = {
  id: string;
  type: NotificationType;
  actor: AuthorSummary | null;
  targetType: string | null;
  targetId: string | null;
  readAt: string | null;
  createdAt: string;
  /** "system" only: the staff reason on the user's hidden or removed item. */
  detail: string | null;
};
