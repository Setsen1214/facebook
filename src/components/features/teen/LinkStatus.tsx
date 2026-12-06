"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatDate, t } from "@/lib/i18n/format";
import { teenLinkCopy as m } from "@/lib/i18n/mn/teen";
import { revokeParentLink } from "@/server/actions/teen.actions";
import type { ParentLink } from "@/types/teen";

// The teen's parent links with their status (AC-M5-05); open or approved ones can be revoked.
export function LinkStatus({ links }: { links: ParentLink[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  if (links.length === 0) return <p className="text-gray-800">{m.none}</p>;

  async function revoke(linkId: string) {
    const res = await revokeParentLink({ linkId });
    if (!res.ok) return setError(res.error.fields?.form ?? res.error.message);
    router.refresh();
  }

  return (
    <div>
      <ul className="flex flex-col gap-2">
        {links.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-white p-3">
            <Badge tone={l.status === "approved" ? "success" : l.status === "invited" ? "warning" : "neutral"}>{m.status[l.status]}</Badge>
            {l.status === "invited" && <span className="text-sm text-gray-700">{t(m.expires, { date: formatDate(l.expiresAt) })}</span>}
            {(l.status === "invited" || l.status === "approved") && (
              <Button type="button" size="sm" variant="secondary" className="ml-auto" onClick={() => void revoke(l.id)}>{m.revoke}</Button>
            )}
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
