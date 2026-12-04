import { z } from "zod";
import { feedCopy as m } from "@/lib/i18n/mn/feed";
import { POST_KINDS } from "./posts.schema";

// GET /api/search (spec features M2, AC-M2-05, AC-M2-13): q 2-80 characters, a type tab
// and, for posts, an optional kind filter. A query starting with '#' matches a hashtag.

export const SEARCH_TYPES = ["people", "posts", "businesses"] as const;
export type SearchType = (typeof SEARCH_TYPES)[number];

export const searchQuerySchema = z.object({
  q: z.string({ message: m.searchQueryInvalid }).trim().min(2, { message: m.searchQueryInvalid }).max(80, { message: m.searchQueryInvalid }),
  type: z.enum(SEARCH_TYPES, { message: m.searchTypeInvalid }).default("posts"),
  kind: z.enum(POST_KINDS, { message: m.kindInvalid }).optional(),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;
