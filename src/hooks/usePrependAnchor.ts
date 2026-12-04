"use client";

import { useLayoutEffect, useRef } from "react";

// Keeps the reader in place when older messages are prepended at the top of a chat
// (orchestrator fix). It remembers where the oldest shown message sat in the viewport
// (after every layout and on scroll); when a page of older messages arrives, the old
// first message moves down and the window scrolls by the same amount. If the browser
// already anchored the scroll, the difference is 0 and nothing moves.

const find = (id: string) => document.querySelector<HTMLElement>(`[data-message-id="${CSS.escape(id)}"]`);

export function usePrependAnchor(oldestId: string | undefined) {
  const anchor = useRef<{ id: string; top: number } | null>(null);

  useLayoutEffect(() => {
    const before = anchor.current;
    if (before && oldestId && before.id !== oldestId) {
      const el = find(before.id);
      const diff = el ? el.getBoundingClientRect().top - before.top : 0;
      if (diff !== 0) window.scrollBy(0, diff);
    }
    const capture = () => {
      const el = oldestId ? find(oldestId) : null;
      anchor.current = el && oldestId ? { id: oldestId, top: el.getBoundingClientRect().top } : null;
    };
    capture();
    window.addEventListener("scroll", capture, { passive: true });
    return () => window.removeEventListener("scroll", capture);
  }, [oldestId]);
}
