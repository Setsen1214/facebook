import type { Metadata } from "next";
import { InviteList } from "@/components/features/invites/InviteList";
import { invitesCopy as m } from "@/lib/i18n/mn/invites";
import { myInvites } from "@/server/services/invites.service";

// /invites (spec features M6, AC-M6-01, AC-M6-02). The proxy sends signed-out visitors to
// /login; the DB decides who may create links (verified, Main, not demo, max 5).
export const metadata: Metadata = { title: m.title, robots: { index: false } };

export default async function InvitesPage() {
  const res = await myInvites();
  if (!res.ok) throw new Error(m.notAllowed);
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-3 px-3 py-4 focus:outline-none sm:px-0">
      <h1 className="text-xl font-bold text-gray-900">{m.title}</h1>
      <p className="text-sm text-gray-700">{m.intro}</p>
      <InviteList overview={res.data} />
    </main>
  );
}
