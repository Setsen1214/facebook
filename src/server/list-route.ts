import type { NextResponse } from "next/server";
import type { z } from "zod";
import { logger } from "@/lib/logger";
import { fail, failFromError, toResponse } from "@/server/http";
import { fieldsFrom } from "@/server/validators/auth.schema";
import { paginationFrom, type PaginationInput } from "@/server/validators/pagination.schema";
import type { ApiResult } from "@/types/api";
import type { Page } from "@/types/post";

// Shared body of every cursor list route (spec features "Cursor pagination contract",
// AC-M2-11, AC-M2-32): cursor and limit through lib/cursor (limit clamped to 10-20, a bad
// cursor is VALIDATION), extra query params through the route's Zod schema, then
// { ok, data: { items, nextCursor } }. Per-user data: never cached. Query values are
// never logged.

export async function listRoute<S extends z.ZodType, T>(
  name: string,
  request: Request,
  query: S,
  run: (params: z.output<S>, page: PaginationInput) => Promise<ApiResult<Page<T>>>,
): Promise<NextResponse> {
  let result: ApiResult<Page<T>>;
  try {
    const params = new URL(request.url).searchParams;
    const page = paginationFrom(params);
    const extra = await query.safeParseAsync(Object.fromEntries(params));
    if (!page.success) result = fail("VALIDATION", { fields: fieldsFrom(page.error) });
    else if (!extra.success) result = fail("VALIDATION", { fields: fieldsFrom(extra.error) });
    else result = await run(extra.data, page.data);
  } catch (error) {
    logger.error(`api.${name} failed`, { errorName: error instanceof Error ? error.name : "unknown" });
    result = failFromError(error);
  }
  const response = toResponse(result);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
