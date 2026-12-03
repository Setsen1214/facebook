import type { ApiResult } from "@/types/api";

export async function api<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  return (await res.json()) as ApiResult<T>;
}
