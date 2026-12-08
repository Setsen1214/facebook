"use client";

import { Icon } from "@/components/ui/Icon";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import { confirmDeal } from "@/server/actions/market-deals.actions";
import type { Deal } from "@/types/market";

// Both confirmations of a deal (AC-M3-05). Each party confirms their own side once; the
// deal completes when both have. A repeat is a no-op on the server.
type Props = { deal: Deal; role: "seller" | "buyer" };

function Side({ label, at }: { label: string; at: string | null }) {
  return (
    <li className="flex min-h-11 items-center justify-between gap-3">
      <span className="text-fg">{label}</span>
      <Badge tone={at ? "success" : "neutral"}>{at ? <Icon name="check" size={14} strong /> : m.deal.waiting}</Badge>
    </li>
  );
}

export function DealPanel({ deal, role }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mine = role === "seller" ? deal.sellerConfirmedAt : deal.buyerConfirmedAt;

  async function confirm() {
    setBusy(true);
    setError(null);
    const res = await confirmDeal({ dealId: deal.id });
    setBusy(false);
    if (res.ok) router.refresh();
    else setError(res.error.message);
  }

  return (
    <section aria-labelledby="deal-status" className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
      <h2 id="deal-status" className="font-semibold text-fg">{m.deal.title}</h2>
      <ul className="flex flex-col">
        <Side label={m.deal.seller} at={deal.sellerConfirmedAt} />
        <Side label={m.deal.buyer} at={deal.buyerConfirmedAt} />
      </ul>
      {deal.completedAt ? (
        <p role="status" className="font-medium text-success">{m.deal.completed}</p>
      ) : mine ? (
        <p role="status" className="text-fg-muted">{m.deal.confirmed}</p>
      ) : (
        <Button onClick={() => void confirm()} loading={busy}>{m.deal.confirm}</Button>
      )}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </section>
  );
}
