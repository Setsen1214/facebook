import type { Metadata } from "next";
import Link from "next/link";
import { GroupCard } from "@/components/features/teen/GroupCard";
import { teenSocialCopy as m } from "@/lib/i18n/copy/teen-social";
import { listTeenGroups } from "@/server/services/teen-groups.service";

// /teen/groups (spec features M5, AC-M5-09, AC-M5-12): active groups and the caller's own pending ones.
export function generateMetadata(): Metadata {
  return { title: m.groupsTitle, robots: { index: false } };
}

export default async function TeenGroupsPage() {
  const groups = await listTeenGroups();
  const list = groups.ok ? groups.data : [];
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 flex flex-col gap-3 focus:outline-none">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight text-fg">{m.groupsTitle}</h1>
        <Link href="/teen/groups/new" className="inline-flex min-h-11 items-center rounded-lg bg-teen px-4 font-semibold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring">{m.newGroup}</Link>
      </div>
      {list.length === 0 ? <p className="text-fg">{m.noGroups}</p> : (
        <ul className="flex flex-col gap-3">{list.map((g) => <li key={g.id}><GroupCard group={g} /></li>)}</ul>
      )}
    </main>
  );
}
