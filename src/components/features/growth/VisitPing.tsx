"use client";

import { useEffect, useRef } from "react";

// Counts one landing visit for the visitor's source (AC-M1-25). The route dedupes per
// browser per source per day; the ref also stops the double effect run in development.
export function VisitPing({ source }: { source: string }) {
  const sent = useRef<string | null>(null);
  useEffect(() => {
    if (sent.current === source) return;
    sent.current = source;
    void fetch("/api/growth/visit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ source }),
      keepalive: true,
    }).catch(() => undefined);
  }, [source]);
  return null;
}
