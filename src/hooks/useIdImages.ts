"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { ImageUrls } from "@/types/verification";

// Loads the two 5-minute signed URLs for a request (each load is audited on the server).
// `expired` is set when the URLs time out or an image fails to load; `reload` fetches anew.
export type IdImagesState =
  | { status: "loading" }
  | { status: "ready"; urls: ImageUrls }
  | { status: "expired" }
  | { status: "error"; message: string };

export function useIdImages(requestId: string) {
  const [state, setState] = useState<IdImagesState>({ status: "loading" });

  const reload = useCallback(async () => {
    setState({ status: "loading" });
    const res = await api<ImageUrls>(`/admin/verification/${requestId}/images`);
    setState(res.ok ? { status: "ready", urls: res.data } : { status: "error", message: res.error.message });
  }, [requestId]);

  useEffect(() => {
    // Fetch on mount; reload() also resets to the loading state first.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  useEffect(() => {
    if (state.status !== "ready") return;
    const timer = setTimeout(() => setState({ status: "expired" }), state.urls.expiresInSec * 1000);
    return () => clearTimeout(timer);
  }, [state]);

  const expire = useCallback(() => setState({ status: "expired" }), []);
  return { state, reload, expire };
}
