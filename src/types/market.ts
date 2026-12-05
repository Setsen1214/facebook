import type { AuthorSummary } from "./post";

// Marketplace, deal, review and trust shapes (spec features M3).

export type ListingCondition = "new" | "like_new" | "used" | "for_parts";
export type ListingStatus = "active" | "sold" | "hidden" | "removed";

export type Listing = {
  id: string;
  sellerId: string;
  title: string;
  priceMnt: number;
  categoryId: string;
  categoryName: string | null;
  city: string;
  condition: ListingCondition;
  description: string | null;
  status: ListingStatus;
  imagePaths: string[];
  imageUrls: string[];
  isDemo: boolean;
  createdAt: string;
};

export type ListingDetail = Listing & { seller: AuthorSummary; isMine: boolean; viewerVerified: boolean };

export type Deal = {
  id: string;
  listingId: string;
  sellerId: string;
  buyerId: string;
  conversationId: string | null;
  sellerConfirmedAt: string | null;
  buyerConfirmedAt: string | null;
  completedAt: string | null;
  createdAt: string;
};

export type Review = { id: string; dealId: string; authorId: string; subjectId: string; stars: number; body: string | null; createdAt: string };

export type TrustPartView = { key: string; points: number; count?: number; average?: number };
export type TrustScore = { userId: string; score: number; parts: TrustPartView[]; computedAt: string };

/** One Mongolian explanation line of the trust panel (from lib/trust-explain). */
export type TrustLine = { key: string; text: string; points: string };
export type TrustView = TrustScore & { lines: TrustLine[] };

/** One row of the caller's deals list (/deals). */
export type DealSummary = { id: string; listingTitle: string | null; role: "seller" | "buyer"; completed: boolean; createdAt: string };
