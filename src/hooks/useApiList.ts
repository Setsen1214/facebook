"use client";

import { apiList, toQuery, type ListParams } from "@/lib/api-client";
import { useInfiniteList } from "@/hooks/useInfiniteList";

// One GET /api/<path> cursor list through useInfiniteList (AC-M2-32). The params form the
// list key, so changing a filter starts over from page 1.

const byId = (item: unknown) => (item as { id: string }).id;

export function useApiList<T>(path: string, params: ListParams = {}, options: { enabled?: boolean; getId?: (item: T) => string } = {}) {
  return useInfiniteList<T>({
    key: `${path}${toQuery(params)}`,
    fetchPage: (cursor, signal) => apiList<T>(path, params, cursor, signal),
    getId: options.getId ?? byId,
    enabled: options.enabled,
  });
}
