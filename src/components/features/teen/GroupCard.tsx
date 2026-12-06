"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { teenSocialCopy as m } from "@/lib/i18n/mn/teen-social";
import { joinTeenGroup, leaveTeenGroup } from "@/server/actions/teen-social.actions";
import type { TeenGroup } from "@/types/teen";
import { TeenReportButton } from "./TeenReportButton";

// One teen group (AC-M5-09, AC-M5-12): kind, status (pending until staff approve), join or leave.
export function GroupCard({ group, heading = "h2" }: { group: TeenGroup; heading?: "h1" | "h2" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const H = heading;
  async function toggle() {
    const res = group.member ? await leaveTeenGroup({ groupId: group.id }) : await joinTeenGroup({ groupId: group.id });
    if (!res.ok) return setError(res.error.fields?.form ?? res.error.message);
    router.refresh();
  }
  return (
    <article className="rounded-xl border border-teal-200 bg-white p-4">
      <H className="text-lg font-semibold text-gray-900">
        {heading === "h2" ? <Link href={`/teen/groups/${group.id}`} className="hover:underline">{group.name}</Link> : group.name}
      </H>
      <div className="my-1 flex flex-wrap gap-2">
        <Badge>{m.groupKinds[group.kind]}</Badge>
        {group.status === "pending" && <Badge tone="warning">{m.groupPending}</Badge>}
        {group.status === "rejected" && <Badge tone="danger">{m.groupRejected}</Badge>}
        {group.member && <Badge tone="success">{m.member}</Badge>}
      </div>
      {group.description && <p className="text-gray-800">{group.description}</p>}
      <div className="mt-2 flex items-center gap-2">
        {group.status === "active" && <Button size="sm" variant={group.member ? "secondary" : "primary"} onClick={() => void toggle()}>{group.member ? m.leave : m.join}</Button>}
        {group.status === "active" && <TeenReportButton targetType="teen_group" targetId={group.id} />}
      </div>
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </article>
  );
}
