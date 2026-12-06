"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { parentCopy as m } from "@/lib/i18n/mn/teen-parent";
import { parentRemoveFriend, revokeParentLink } from "@/server/actions/teen.actions";
import type { ParentOverview } from "@/types/teen";
import { PrivacyToggles } from "./PrivacyToggles";

// Parent dashboard (AC-M5-14, AC-M5-15): per linked teen only friends (with remove),
// groups and privacy settings. There is no message view: "Messages are private".
type Teen = ParentOverview & { linkId: string };

export function ParentDashboard({ teens }: { teens: Teen[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const run = async (p: Promise<{ ok: boolean; error?: { message: string; fields?: Record<string, string> } }>) => {
    const res = await p;
    if (!res.ok) return setError(res.error?.fields?.form ?? res.error?.message ?? null);
    setError(null);
    router.refresh();
  };
  if (teens.length === 0) return <p className="text-gray-800">{m.none}</p>;

  return (
    <div className="flex flex-col gap-4">
      <p role="note" className="rounded-lg border-l-4 border-teal-800 bg-white p-3 font-semibold text-gray-900">{m.messagesPrivate}</p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {teens.map((teen) => (
        <Card key={teen.teenId} title={teen.displayName}>
          <h3 className="mt-2 font-semibold">{m.friends}</h3>
          {teen.friends.length === 0 ? <p className="text-gray-700">{m.noFriends}</p> : (
            <ul className="flex flex-col gap-1">
              {teen.friends.map((f) => (
                <li key={f.userId} className="flex items-center justify-between gap-2">
                  {f.displayName}
                  <Button size="sm" variant="secondary" onClick={() => void run(parentRemoveFriend({ teenId: teen.teenId, userId: f.userId }))}>{m.removeFriend}</Button>
                </li>
              ))}
            </ul>
          )}
          <h3 className="mt-3 font-semibold">{m.groups}</h3>
          {teen.groups.length === 0 ? <p className="text-gray-700">{m.noGroups}</p> : (
            <ul className="list-inside list-disc">{teen.groups.map((g) => <li key={g.id}>{g.name}</li>)}</ul>
          )}
          <h3 className="mt-3 font-semibold">{m.privacy}</h3>
          <PrivacyToggles teenId={teen.teenId} initial={teen.settings} />
          <Button size="sm" variant="danger" className="mt-3" onClick={() => void run(revokeParentLink({ linkId: teen.linkId }))}>{m.revoke}</Button>
        </Card>
      ))}
    </div>
  );
}
