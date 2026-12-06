import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GroupCard } from "@/components/features/teen/GroupCard";
import { TeenFeed } from "@/components/features/teen/TeenFeed";
import { teenSocialCopy as m } from "@/lib/i18n/mn/teen-social";
import { teenGroup } from "@/server/services/teen-groups.service";

// /teen/groups/[id] (spec features M5, AC-M5-12): the group and its posts; members post here.
export const metadata: Metadata = { title: m.groupsTitle, robots: { index: false } };

export default async function TeenGroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const group = await teenGroup(id);
  if (!group.ok) notFound();
  const active = group.data.status === "active";
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-3 px-3 focus:outline-none sm:px-0">
      <GroupCard group={group.data} heading="h1" />
      {active && <TeenFeed groupId={id} label={m.groupFeed} composer={group.data.member} />}
    </main>
  );
}
