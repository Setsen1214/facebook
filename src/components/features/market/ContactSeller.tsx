"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { LockedAction } from "@/components/features/verification/LockedAction";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import { contactSeller, startDeal } from "@/server/actions/market-deals.actions";

// "Contact seller" and "Start deal" (AC-M3-04, AC-M3-05). Contact opens the DM with the
// seller; a deal needs that conversation first. Unverified buyers see the locked control
// with the reason; the seller sees a note instead (self-contact is refused by the server).
type Props = { listingId: string; isMine: boolean; viewerVerified: boolean };

export function ContactSeller({ listingId, isMine, viewerVerified }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<"contact" | "deal" | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (isMine) return <p className="text-sm text-fg-muted">{m.contactSelf}</p>;
  if (!viewerVerified) return <LockedAction hint={m.contactUnverified}>{m.contactSeller}</LockedAction>;

  async function contact() {
    setBusy("contact");
    setError(null);
    const res = await contactSeller({ listingId });
    setBusy(null);
    if (res.ok) router.push(`/messages/${res.data.conversationId}`);
    else setError(res.error.message);
  }

  async function deal() {
    setBusy("deal");
    setError(null);
    const res = await startDeal({ listingId });
    setBusy(null);
    if (res.ok) router.push(`/deals/${res.data.dealId}`);
    else setError(res.error.code === "CONFLICT" ? m.errors.noConversation : res.error.message);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void contact()} loading={busy === "contact"} disabled={busy !== null}>{m.contactSeller}</Button>
        <Button variant="secondary" onClick={() => void deal()} loading={busy === "deal"} disabled={busy !== null}>{m.startDeal}</Button>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
