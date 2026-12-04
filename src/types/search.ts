import type { Business } from "./business";
import type { AuthorSummary, Post } from "./post";

// Search results (spec features M2 GET /api/search, AC-M2-13). One tab per request, so a
// page holds one kind of item; the tag lets the UI render any page with one switch.

export type PersonResult = AuthorSummary & { city: string | null };

export type SearchItem =
  | { type: "person"; person: PersonResult }
  | { type: "post"; post: Post }
  | { type: "business"; business: Business };
