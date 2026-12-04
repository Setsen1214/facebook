"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { PublicStats } from "@/types/stats";

export const STATS_POLL_MS = 10_000;

export type StatsState = { stats: PublicStats | null; failed: boolean };

/** Public stats from /api/stats, refreshed every 10 seconds without a reload (AC-M1-26). */
export function useStats(pollMs = STATS_POLL_MS): StatsState {
  const [state, setState] = useState<StatsState>({ stats: null, failed: false });

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await api<PublicStats>("/stats", { cache: "no-store" });
        if (!alive) return;
        setState((prev) => (res.ok ? { stats: res.data, failed: false } : { ...prev, failed: true }));
      } catch {
        if (alive) setState((prev) => ({ ...prev, failed: true }));
      }
    };
    void load();
    const timer = setInterval(() => void load(), pollMs);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [pollMs]);

  return state;
}
