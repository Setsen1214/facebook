import type { Metadata } from "next";
import { InviteParentForm } from "@/components/features/teen/InviteParentForm";
import { LinkStatus } from "@/components/features/teen/LinkStatus";
import { Card } from "@/components/ui/Card";
import { teenLinkCopy as m } from "@/lib/i18n/copy/teen";
import { myParentLinks } from "@/server/services/parent-links.service";

// /teen/link-parent (spec features M5, AC-M5-05): invite a parent, see link statuses.
export function generateMetadata(): Metadata {
  return { title: m.title, robots: { index: false } };
}

export default async function LinkParentPage() {
  const links = await myParentLinks("teen");
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 flex flex-col gap-3 focus:outline-none">
      <h1 className="text-xl font-bold tracking-tight text-fg">{m.title}</h1>
      <Card><InviteParentForm /></Card>
      <Card title={m.statusTitle}><LinkStatus links={links.ok ? links.data : []} /></Card>
    </main>
  );
}
