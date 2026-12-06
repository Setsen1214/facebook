"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore, type MouseEvent, type TouchEvent } from "react";
import { clickDirection, clampIndex, indexForKey, indexFromHash, swipeDirection } from "@/components/features/pitch/nav";

// Slide navigation for the pitch deck: the URL hash is the source of truth (one hash per
// slide, back/forward and deep links work); keys, clicks and swipes replace the hash.

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
const readHash = () => window.location.hash;
const serverHash = () => "";

const INTERACTIVE = "a, button, input, textarea, select, summary, [role='button']";

export function usePitchNav(slugs: readonly string[]) {
  const total = slugs.length;
  const hash = useSyncExternalStore(subscribe, readHash, serverHash);
  const index = indexFromHash(hash, slugs);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const go = useCallback(
    (i: number) => {
      const next = clampIndex(i, total);
      window.location.replace(`#${slugs[next] ?? ""}`);
    },
    [slugs, total],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      if (e.key === " " && target?.closest(INTERACTIVE)) return;
      const next = indexForKey(e.key, index, total);
      if (next === null) return;
      e.preventDefault();
      if (next !== index) go(next);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index, total]);

  const onClick = useCallback(
    (e: MouseEvent<HTMLElement>) => {
      if ((e.target as HTMLElement).closest(INTERACTIVE)) return;
      if (window.getSelection()?.toString()) return;
      go(index + clickDirection(e.clientX, e.currentTarget.clientWidth));
    },
    [go, index],
  );

  const onTouchStart = useCallback((e: TouchEvent<HTMLElement>) => {
    const t = e.touches[0];
    touch.current = t ? { x: t.clientX, y: t.clientY } : null;
  }, []);

  const onTouchEnd = useCallback(
    (e: TouchEvent<HTMLElement>) => {
      const start = touch.current;
      const t = e.changedTouches[0];
      touch.current = null;
      if (!start || !t) return;
      const dir = swipeDirection(t.clientX - start.x, t.clientY - start.y);
      if (dir !== 0) go(index + dir);
    },
    [go, index],
  );

  return { index, total, go, handlers: { onClick, onTouchStart, onTouchEnd } };
}
