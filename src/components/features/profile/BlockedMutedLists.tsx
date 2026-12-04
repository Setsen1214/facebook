"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { profileCopy as m } from "@/lib/i18n/mn/profile";
import { unblock, unmute } from "@/server/actions/social.actions";
import type { AuthorSummary } from "@/types/post";

// /settings/privacy lists (AC-M2-15, AC-M2-16): the caller's own blocked and muted users,
// each with an unblock or unmute button. Names are text only.
type ListProps = { title: string; empty: string; action: string; initial: AuthorSummary[]; run: (input: unknown) => Promise<{ ok: boolean; error?: { message: string } }> };

function RelationList({ title, empty, action, initial, run }: ListProps) {
  const [users, setUsers] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  async function remove(id: string) {
    const res = await run({ userId: id });
    if (res.ok) setUsers((list) => list.filter((u) => u.id !== id));
    else setError(res.error?.message ?? "");
  }

  return (
    <Card title={title}>
      {users.length === 0 ? <EmptyState title={empty} className="py-4" /> : (
        <ul aria-label={title} className="flex flex-col divide-y divide-gray-200">
          {users.map((u) => (
            <li key={u.id} className="flex items-center gap-3 py-2">
              <Avatar name={u.displayName} src={u.avatarUrl} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-gray-900">{u.displayName}</span>
                <span className="block text-sm text-gray-700">@{u.handle}</span>
              </span>
              <Button size="sm" variant="secondary" onClick={() => void remove(u.id)} aria-label={`${action}: ${u.displayName}`}>{action}</Button>
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </Card>
  );
}

export function BlockedMutedLists({ blocked, muted }: { blocked: AuthorSummary[]; muted: AuthorSummary[] }) {
  return (
    <div className="flex flex-col gap-4">
      <RelationList title={m.blockedList} empty={m.emptyBlocked} action={m.unblock} initial={blocked} run={unblock} />
      <RelationList title={m.mutedList} empty={m.emptyMuted} action={m.unmute} initial={muted} run={unmute} />
    </div>
  );
}
