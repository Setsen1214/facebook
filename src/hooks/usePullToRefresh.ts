"use client";

import { useRef, useState, type TouchEvent } from "react";

// Pull-to-refresh with plain touch events (AC-M2-12). A pull starts only when the page is
// scrolled to the top; past THRESHOLD px (after damping) releasing calls onRefresh. Lists
// also show a refresh button, so mouse, keyboard and screen-reader users are covered.

export const PULL_THRESHOLD = 64;
const PULL_MAX = 96;
const DAMPING = 0.5;

export function usePullToRefresh(onRefresh: () => Promise<unknown> | void) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef<number | null>(null);
  const distance = useRef(0);

  const set = (value: number) => {
    distance.current = value;
    setPull(value);
  };

  const handlers = {
    onTouchStart(e: TouchEvent) {
      if (refreshing || window.scrollY > 0) return;
      startY.current = e.touches[0]?.clientY ?? null;
    },
    onTouchMove(e: TouchEvent) {
      if (startY.current === null) return;
      const dy = (e.touches[0]?.clientY ?? startY.current) - startY.current;
      set(dy > 0 ? Math.min(PULL_MAX, dy * DAMPING) : 0);
    },
    async onTouchEnd() {
      if (startY.current === null) return;
      startY.current = null;
      const ready = distance.current >= PULL_THRESHOLD;
      set(0);
      if (!ready) return;
      setRefreshing(true);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
      }
    },
  };

  return { pull, refreshing, ready: pull >= PULL_THRESHOLD, handlers };
}
