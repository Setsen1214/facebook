import type { AuthorSummary, ContentStatus } from "./post";

// Comment shapes (spec features M2 GET /api/comments): top-level comments carry their
// first 3 replies; more replies come from the same route with parentId.

export type Comment = {
  id: string;
  postId: string;
  parentId: string | null;
  author: AuthorSummary;
  body: string;
  status: ContentStatus;
  /** Staff reason; only the author (and staff) can see a hidden or removed comment. */
  moderationReason: string | null;
  likeCount: number;
  viewerLiked: boolean;
  createdAt: string;
};

export type CommentThread = Comment & { replies: Comment[]; hasMoreReplies: boolean };
