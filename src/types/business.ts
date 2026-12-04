import type { ContentStatus } from "./post";

// Business, product and category shapes (spec features M2, AC-M2-02, AC-M2-03, AC-M2-18).

export type ContactKind = "message" | "email" | "phone_link";

export type Category = { id: string; kind: "business" | "listing"; slug: string; nameMn: string; sort: number; active: boolean };

export type Business = {
  id: string;
  ownerId: string;
  name: string;
  categoryId: string;
  categoryName: string | null;
  city: string | null;
  bio: string | null;
  avatarUrl: string | null;
  contactKind: ContactKind;
  contactValue: string | null;
  status: ContentStatus;
  moderationReason: string | null;
  createdAt: string;
};

export type Product = {
  id: string;
  businessId: string;
  name: string;
  priceMnt: number;
  imageUrl: string | null;
  description: string | null;
};
