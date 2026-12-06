import type { Metadata } from "next";
import { GroupForm } from "@/components/features/teen/GroupForm";
import { Card } from "@/components/ui/Card";
import { teenSocialCopy as m } from "@/lib/i18n/mn/teen-social";

// /teen/groups/new (spec features M5, AC-M5-12): a new group waits for staff approval.
export const metadata: Metadata = { title: m.newGroup, robots: { index: false } };

export default function NewTeenGroupPage() {
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-3 px-3 focus:outline-none sm:px-0">
      <h1 className="text-xl font-bold text-gray-900">{m.newGroup}</h1>
      <Card><GroupForm /></Card>
    </main>
  );
}
