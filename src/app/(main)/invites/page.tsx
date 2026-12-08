import type { Metadata } from "next";
import { InviteList } from "@/components/features/invites/InviteList";
import { invitesCopy as m } from "@/lib/i18n/copy/invites";
import { myInvites } from "@/server/services/invites.service";

// /invites (spec features M6, AC-M6-01, AC-M6-02). The proxy sends signed-out visitors to
// /login; the DB decides who may create links (verified, Main, not demo, max 5).
export function generateMetadata(): Metadata {
  return { title: m.title, robots: { index: false } };
}

export default async function InvitesPage() {
  const res = await myInvites();
  if (!res.ok) throw new Error(m.notAllowed);
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 flex flex-col gap-3 focus:outline-none">
      <h1 className="text-xl font-bold tracking-tight text-fg">{m.title}</h1>
      <p className="text-sm text-fg-muted">{m.intro}</p>
      <InviteList overview={res.data} />
    </main>
  );
}
