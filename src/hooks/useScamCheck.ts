"use client";

import { useRef, useState } from "react";
import { api } from "@/lib/api-client";
import type { ScamCheckResult } from "@/types/scam";

// Public scam check (AC-M3-11, AC-M3-12) through GET /api/scam-check. The query may be a
// phone number: it stays in memory only (never in the page URL or storage), and a newer
// search drops the answer of an older one.
export type ScamCheckState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; result: ScamCheckResult }
  | { status: "error"; message: string; fields?: Record<string, string> };

export function useScamCheck() {
  const [state, setState] = useState<ScamCheckState>({ status: "idle" });
  const seq = useRef(0);

  async function search(q: string) {
    const id = ++seq.current;
    setState({ status: "loading" });
    const res = await api<ScamCheckResult>(`/scam-check?q=${encodeURIComponent(q)}`, { method: "GET", cache: "no-store" });
    if (id !== seq.current) return;
    setState(res.ok ? { status: "done", result: res.data } : { status: "error", message: res.error.message, fields: res.error.fields });
  }

  return { state, search };
}
