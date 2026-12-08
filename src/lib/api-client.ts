import { errorMessage } from "@/lib/i18n/copy/errors";
import type { ApiResult } from "@/types/api";
import type { Page } from "@/types/post";

// Browser helper for the JSON routes (spec 4.2). A response that is not JSON (a proxy
// error page, offline) becomes INTERNAL so callers always get the { ok, error } shape.

const notJson = (): ApiResult<never> => ({ ok: false, error: { code: "INTERNAL", message: errorMessage("INTERNAL") } });

export async function api<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  try {
    return (await res.json()) as ApiResult<T>;
  } catch {
    return notJson();
  }
}

export type ListParams = Record<string, string | number | null | undefined>;

/** Query string from params; empty and missing values are left out. */
export function toQuery(params: ListParams): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

/** One page of a cursor list route: GET /api/<path>?...params&cursor&limit. */
export function apiList<T>(path: string, params: ListParams, cursor: string | null, signal?: AbortSignal) {
  return api<Page<T>>(`${path}${toQuery({ ...params, cursor })}`, { method: "GET", signal });
}
