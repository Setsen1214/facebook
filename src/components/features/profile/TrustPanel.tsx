"use client";

import { useState } from "react";
import { t } from "@/lib/i18n/format";
import { trustCopy as m } from "@/lib/i18n/mn/trust";
import type { TrustView } from "@/types/market";
import { TrustDrawer } from "./TrustDrawer";

// Trust score badge with an explanation button (AC-M3-07), on profiles and listings.
// No stored score yet: "no score yet", and the formula is still one tap away.
export function TrustPanel({ trust }: { trust: TrustView | null }) {
  const [open, setOpen] = useState(false);
  return (
    <section aria-label={m.title} className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium text-gray-900">{m.title}:</span>
      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-bold tabular-nums text-blue-900" data-testid="trust-score">
        {trust ? t(m.scoreOf, { score: trust.score }) : m.none}
      </span>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-blue-800 underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
        {m.explain}
      </button>
      <TrustDrawer open={open} onClose={() => setOpen(false)} lines={trust?.lines ?? []} />
    </section>
  );
}
