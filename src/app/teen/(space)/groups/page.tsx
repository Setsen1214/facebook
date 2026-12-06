import type { Metadata } from "next";
import Link from "next/link";
import { GroupCard } from "@/components/features/teen/GroupCard";
import { teenSocialCopy as m } from "@/lib/i18n/mn/teen-social";
import { listTeenGroups } from "@/server/services/teen-groups.service";

// /teen/groups (spec features M5, AC-M5-09, AC-M5-12): active groups and the caller's own pending ones.
export const metadata: Metadata = { title: m.groupsTitle, robots: { index: false } };

export default async function TeenGroupsPage() {
  const groups = await listTeenGroups();
  const list = groups.ok ? groups.data : [];
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-3 px-3 focus:outline-none sm:px-0">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">{m.groupsTitle}</h1>
        <Link href="/teen/groups/new" className="inline-flex min-h-11 items-center rounded-lg bg-teal-800 px-4 font-semibold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">{m.newGroup}</Link>
      </div>
      {list.length === 0 ? <p className="text-gray-800">{m.noGroups}</p> : (
        <ul className="flex flex-col gap-3">{list.map((g) => <li key={g.id}><GroupCard group={g} /></li>)}</ul>
      )}
    </main>
  );
}
