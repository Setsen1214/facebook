"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ReportDialog } from "@/components/features/feed/ReportDialog";
import { businessCopy as m } from "@/lib/i18n/copy/profile";
import { openConversation } from "@/server/actions/messages.actions";
import type { Business } from "@/types/business";

// Contact button (message opens a DM with the owner; email and phone open the device app)
// and report (AC-M2-02, AC-M2-19). Values were validated on save; links are built here.
export function BusinessActions({ business, isOwner }: { business: Business; isOwner: boolean }) {
  const router = useRouter();
  const [reporting, setReporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const link = "inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-medium text-white hover:bg-primary-hover";

  async function message() {
    const res = await openConversation({ userId: business.ownerId });
    if (res.ok) router.push(`/messages/${res.data.conversationId}`);
    else setError(res.error.message);
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {!isOwner && business.contactKind === "message" && <Button onClick={() => void message()}>{m.contact}</Button>}
      {!isOwner && business.contactKind === "email" && business.contactValue && (
        <a href={`mailto:${encodeURIComponent(business.contactValue).replace("%40", "@")}`} className={link}>{m.contact}</a>
      )}
      {!isOwner && business.contactKind === "phone_link" && business.contactValue && (
        <a href={`tel:${business.contactValue.replace(/[^\d+]/g, "")}`} className={link}>{m.contact}</a>
      )}
      {!isOwner && <Button variant="ghost" onClick={() => setReporting(true)}>{m.report}</Button>}
      {error && <p role="alert" className="w-full text-sm text-danger">{error}</p>}
      {reporting && <ReportDialog targetType="business" targetId={business.id} onClose={() => setReporting(false)} />}
    </div>
  );
}
