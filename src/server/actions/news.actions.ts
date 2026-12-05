"use server";

import { runAction } from "@/server/actions/run-action";
import * as svc from "@/server/services/articles.service";
import { editArticleSchema, publishArticleSchema } from "@/server/validators/news.schema";
import type { ApiResult } from "@/types/api";

// Article adapters (spec features M4 publishArticle, editArticle; AC-M4-02..04). Only
// writers of an approved outlet publish; every later edit needs a correction summary.

export async function publishArticle(input: unknown): Promise<ApiResult<{ id: string }>> {
  return runAction("publishArticle", publishArticleSchema, input, (data) => svc.publishArticle(data));
}

export async function editArticle(input: unknown): Promise<ApiResult<{ id: string; correctionId: string }>> {
  return runAction("editArticle", editArticleSchema, input, (data) => svc.editArticle(data));
}
