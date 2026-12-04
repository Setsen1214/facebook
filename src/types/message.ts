import type { AuthorSummary } from "./post";

// Direct message shapes (spec features M2, AC-M2-22..25).

export type ConversationSummary = {
  id: string;
  peer: AuthorSummary;
  lastMessageAt: string | null;
  unread: number;
  /** A block exists in either direction: messages are hidden and the composer is disabled. */
  blocked: boolean;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string | null;
  imageUrl: string | null;
  readAt: string | null;
  deletedAt: string | null;
  createdAt: string;
};

export type OpenConversationError = "not_allowed" | "not_verified" | "blocked" | "age_rule";
