import type { Metadata } from "next";
import { InviteParentForm } from "@/components/features/teen/InviteParentForm";
import { LinkStatus } from "@/components/features/teen/LinkStatus";
import { Card } from "@/components/ui/Card";
import { teenLinkCopy as m } from "@/lib/i18n/mn/teen";
import { myParentLinks } from "@/server/services/parent-links.service";

// /teen/link-parent (spec features M5, AC-M5-05): invite a parent, see link statuses.
export const metadata: Metadata = { title: m.title, robots: { index: false } };

export default async function LinkParentPage() {
  const links = await myParentLinks("teen");
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-3 px-3 focus:outline-none sm:px-0">
      <h1 className="text-xl font-bold text-gray-900">{m.title}</h1>
      <Card><InviteParentForm /></Card>
      <Card title={m.statusTitle}><LinkStatus links={links.ok ? links.data : []} /></Card>
    </main>
  );
}
