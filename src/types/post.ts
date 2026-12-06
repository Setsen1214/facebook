// Post shapes shared by services, routes and UI (spec features M2 GET /api/feed).

export type PostKind = "post" | "supplier" | "partner" | "employee";
export type ContentStatus = "visible" | "hidden" | "removed";

export type AuthorSummary = {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  verified: boolean;
  /** Seeded demo account (AC-M6-16); absent for real accounts. */
  isDemo?: boolean;
};

export type PostImage = { url: string; position: number };

export type Post = {
  id: string;
  author: AuthorSummary;
  businessId: string | null;
  kind: PostKind;
  body: string;
  images: PostImage[];
  /** The reposted original, or "unavailable" when it was hidden or removed later. */
  repostOf: Post | "unavailable" | null;
  status: ContentStatus;
  moderationReason: string | null;
  likeCount: number;
  commentCount: number;
  viewerLiked: boolean;
  editedAt: string | null;
  createdAt: string;
};

export type Page<T> = { items: T[]; nextCursor: string | null };
