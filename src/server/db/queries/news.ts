import type { ArticleCard, Outlet, OutletStatus } from "@/types/news";

// News rows to API shapes (spec features M4). Article cards embed the outlet name, slug
// and demo flag. Ordering is always published_at then id, newest first: there is no
// engagement or boost column to sort by (AC-M4-05, AC-X-06).

export const ARTICLE_COLUMNS =
  "id, outlet_id, author_name, title, body, published_at, updated_at, status, is_demo, outlets(name, slug, is_demo)";
export const OUTLET_COLUMNS = "id, name, slug, description, status, is_demo, created_at";
const EXCERPT = 240;

export type ArticleRow = {
  id: string; outlet_id: string; author_name: string; title: string; body: string; published_at: string; updated_at: string;
  status: string; is_demo: boolean; outlets?: { name: string; slug: string; is_demo: boolean } | null;
};

export type OutletRow = { id: string; name: string; slug: string; description: string; status: string; is_demo: boolean; created_at: string };

export function excerpt(body: string): string {
  const flat = body.replace(/\s+/g, " ").trim();
  return flat.length <= EXCERPT ? flat : `${flat.slice(0, EXCERPT - 1).trimEnd()}…`;
}

export function toArticleCard(r: ArticleRow): ArticleCard {
  return {
    id: r.id,
    outletId: r.outlet_id,
    outletName: r.outlets?.name ?? "",
    outletSlug: r.outlets?.slug ?? "",
    outletIsDemo: r.outlets?.is_demo ?? false,
    authorName: r.author_name,
    title: r.title,
    excerpt: excerpt(r.body),
    publishedAt: r.published_at,
    updatedAt: r.updated_at,
    status: r.status === "hidden" ? "hidden" : "published",
    isDemo: r.is_demo,
  };
}

export function toOutlet(r: OutletRow, following: boolean): Outlet {
  return {
    id: r.id, name: r.name, slug: r.slug, description: r.description, status: r.status as OutletStatus,
    isDemo: r.is_demo, createdAt: r.created_at, following,
  };
}
