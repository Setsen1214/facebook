import type { Metadata } from "next";
import { BlockedMutedLists } from "@/components/features/profile/BlockedMutedLists";
import { profileCopy as m } from "@/lib/i18n/copy/profile";
import { listMine } from "@/server/services/blocks.service";

// /settings/privacy (spec features M2, AC-M2-15, AC-M2-16): own blocked and muted users.
export function generateMetadata(): Metadata {
  return { title: m.privacy, robots: { index: false } };
}

export default async function PrivacyPage() {
  const [blocked, muted] = await Promise.all([listMine("blocks"), listMine("mutes")]);
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 flex flex-col gap-4 focus:outline-none">
      <h1 className="text-xl font-bold tracking-tight text-fg">{m.privacy}</h1>
      <BlockedMutedLists blocked={blocked.ok ? blocked.data : []} muted={muted.ok ? muted.data : []} />
    </main>
  );
}
