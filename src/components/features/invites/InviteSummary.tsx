import Link from "next/link";
import { invitesCopy as m } from "@/lib/i18n/copy/invites";
import { myInvites } from "@/server/services/invites.service";

// Own profile only (AC-M6-02): how many people joined through the user's invite links,
// with a link to /invites. Renders nothing when the list cannot be read.
export async function InviteSummary() {
  const res = await myInvites();
  if (!res.ok) return null;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-fg">
      <span>{m.profileSummary.replace("{n}", String(res.data.joinedTotal))}</span>
      <Link href="/invites" className="inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">
        {m.profileLink}
      </Link>
    </p>
  );
}
