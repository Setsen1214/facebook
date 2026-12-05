// News, outlet and context-note shapes (spec features M4).

export type OutletStatus = "pending" | "approved" | "rejected" | "suspended";

export type Outlet = {
  id: string;
  name: string;
  slug: string;
  description: string;
  status: OutletStatus;
  isDemo: boolean;
  createdAt: string;
  following: boolean;
};

export type ArticleSource = { label: string; url: string };
export type Correction = { id: string; summary: string; correctedAt: string };

export type ArticleCard = {
  id: string;
  outletId: string;
  outletName: string;
  outletSlug: string;
  outletIsDemo: boolean;
  authorName: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  updatedAt: string;
  status: "published" | "hidden";
  isDemo: boolean;
};

export type ArticleDetail = ArticleCard & {
  body: string;
  sources: ArticleSource[];
  corrections: Correction[];
  canEdit: boolean;
  viewerVerified: boolean;
};

export type BridgeStatus = "shown" | "needs_more" | "hidden";

export type NoteView = {
  id: string;
  body: string;
  createdAt: string;
  isDemo: boolean;
  isMine: boolean;
  bridge: BridgeStatus;
  myRating: boolean | null;
};

export type ArticleNotes = {
  shown: NoteView[];
  needsRating: NoteView[];
  mine: NoteView | null;
  canAdd: boolean;
  viewerVerified: boolean;
};

export type OutletQueueItem = {
  id: string;
  name: string;
  slug: string;
  description: string;
  createdAt: string;
  hasCert: boolean;
  isOwn: boolean;
};
