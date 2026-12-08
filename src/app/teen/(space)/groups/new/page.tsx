import type { Metadata } from "next";
import { GroupForm } from "@/components/features/teen/GroupForm";
import { Card } from "@/components/ui/Card";
import { teenSocialCopy as m } from "@/lib/i18n/copy/teen-social";

// /teen/groups/new (spec features M5, AC-M5-12): a new group waits for staff approval.
export function generateMetadata(): Metadata {
  return { title: m.newGroup, robots: { index: false } };
}

export default function NewTeenGroupPage() {
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 flex flex-col gap-3 focus:outline-none">
      <h1 className="text-xl font-bold tracking-tight text-fg">{m.newGroup}</h1>
      <Card><GroupForm /></Card>
    </main>
  );
}
