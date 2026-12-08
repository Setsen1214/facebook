"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { listsCopy } from "@/lib/i18n/copy/lists";
import { emptyList, listReducer } from "@/lib/list-state";
import type { ApiResult } from "@/types/api";
import type { Page } from "@/types/post";

// The one cursor-list hook of the app (AC-M2-12, AC-M2-32): feed, search, notifications,
// directory, comments and messages all page through it. `key` names the query: a new key
// starts over from page 1. Stale responses (an older key, a superseded refresh) are dropped.

export type Fetcher<T> = (cursor: string | null, signal: AbortSignal) => Promise<ApiResult<Page<T>>>;

export type InfiniteListOptions<T> = {
  key: string;
  fetchPage: Fetcher<T>;
  getId: (item: T) => string;
  /** False keeps the list idle (for example a search query that is still too short). */
  enabled?: boolean;
};

const errorOf = <T>(res: ApiResult<Page<T>> | null) => (res && !res.ok ? res.error.message : listsCopy.loadError);

export function useInfiniteList<T>({ key, fetchPage, getId, enabled = true }: InfiniteListOptions<T>) {
  const [reducer] = useState(() => listReducer(getId));
  const [state, dispatch] = useReducer(reducer, undefined, emptyList<T>);
  const fetchRef = useRef(fetchPage);
  const cursorRef = useRef<string | null>(null);
  const busy = useRef(false);
  const seq = useRef(0);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    fetchRef.current = fetchPage;
    cursorRef.current = state.cursor;
  });

  const load = useCallback(async (reset: boolean) => {
    if (!reset && busy.current) return;
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    const id = ++seq.current;
    busy.current = true;
    dispatch({ type: "start", reset });
    const res = await fetchRef.current(reset ? null : cursorRef.current, ctrl.signal).catch(() => null);
    if (id !== seq.current) return;
    busy.current = false;
    if (res?.ok) dispatch({ type: "page", page: res.data, reset });
    else dispatch({ type: "fail", message: errorOf(res) });
  }, []);

  useEffect(() => {
    const requests = seq;
    dispatch({ type: "clear" });
    cursorRef.current = null;
    if (enabled) void load(true);
    return () => {
      requests.current++;
      busy.current = false;
      abort.current?.abort();
    };
  }, [key, enabled, load]);

  /** Next page; ignored while a request runs or after the last page. */
  const loadMore = useCallback(() => {
    if (state.hasMore && state.loaded && state.status !== "error") void load(false);
  }, [load, state.hasMore, state.loaded, state.status]);

  /** Fetches page 1 and merges it on top without losing the loaded pages (realtime). */
  const refreshHead = useCallback(async () => {
    const res = await fetchRef.current(null, new AbortController().signal).catch(() => null);
    if (res?.ok) dispatch({ type: "head", items: res.data.items });
  }, []);

  return {
    ...state,
    loadMore,
    /** Reloads from page 1 (pull-to-refresh, retry after an error on page 1). */
    refresh: useCallback(() => load(true), [load]),
    /** Retries the request that failed. */
    retry: useCallback(() => load(!state.loaded), [load, state.loaded]),
    refreshHead,
    patch: useCallback((id: string, patch: (item: T) => T) => dispatch({ type: "patch", id, patch }), []),
    remove: useCallback((id: string) => dispatch({ type: "remove", id }), []),
    /** Drops every loaded item that fails `keep` (for example all posts of a blocked user). */
    filter: useCallback((keep: (item: T) => boolean) => dispatch({ type: "filter", keep }), []),
  };
}

export type InfiniteList<T> = ReturnType<typeof useInfiniteList<T>>;
