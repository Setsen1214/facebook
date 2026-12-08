"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import { markSold } from "@/server/actions/market.actions";
import type { ListingStatus } from "@/types/market";

// Seller toggle between sold and active (AC-M3-03: sold listings leave the market).
export function MarkSoldButton({ id, status }: { id: string; status: ListingStatus }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (status !== "active" && status !== "sold") return null;
  const sold = status === "active";

  async function toggle() {
    setBusy(true);
    setError(null);
    const res = await markSold({ id, sold });
    setBusy(false);
    if (res.ok) router.refresh();
    else setError(res.error.message);
  }

  return (
    <div className="flex flex-col gap-1">
      <Button variant="secondary" size="sm" loading={busy} onClick={() => void toggle()}>{sold ? m.markSold : m.markActive}</Button>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
