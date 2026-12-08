import "server-only";
import { newsFormsCopy } from "@/lib/i18n/copy/news-forms";
import { fail, ok } from "@/server/http";
import { verifiedViewer, viewer } from "@/server/services/viewer.service";
import type { EditArticleInput, PublishArticleInput } from "@/server/validators/news.schema";
import type { ApiResult } from "@/types/api";

// Article writes (spec features M4 publishArticle, editArticle; AC-M4-02..04). Both go
// through DB functions: publish_article() (writer of an approved outlet, 1-10 http/https
// sources in one transaction) and edit_article() (correction summary, a permanent
// article_corrections row, published_at unchanged).
const e = newsFormsCopy.errors;

export async function publishArticle(input: PublishArticleInput): Promise<ApiResult<{ id: string }>> {
  const who = await verifiedViewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db.rpc("publish_article", {
    p_outlet: input.outletId, p_title: input.title, p_body: input.body, p_author_name: input.authorName,
    p_sources: input.sources,
  });
  if (!error && data) return ok({ id: data });
  if (error?.code === "42501") return fail("FORBIDDEN", { fields: { outletId: e.notWriter } });
  if (error?.code === "22023" || error?.code === "23514") return fail("VALIDATION", { fields: { sources: e.sourcesInvalid } });
  throw new Error("articles: publish failed");
}

export async function editArticle(input: EditArticleInput): Promise<ApiResult<{ id: string; correctionId: string }>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db.rpc("edit_article", {
    p_id: input.id, p_title: input.title ?? "", p_body: input.body ?? "", p_summary: input.correctionSummary,
  });
  if (!error && data) return ok({ id: input.id, correctionId: data });
  if (error?.code === "P0002") return fail("NOT_FOUND");
  if (error?.code === "42501") return fail("FORBIDDEN");
  if (error?.code === "22023" || error?.code === "23514") return fail("VALIDATION", { fields: { correctionSummary: e.summaryInvalid } });
  throw new Error("articles: edit failed");
}
