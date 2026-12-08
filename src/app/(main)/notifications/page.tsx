import type { Metadata } from "next";
import { NotificationList } from "@/components/features/notifications/NotificationList";
import { notificationsCopy as m } from "@/lib/i18n/copy/dm";

// /notifications (spec features M2, AC-M2-17).
export function generateMetadata(): Metadata {
  return { title: m.title, robots: { index: false } };
}

export default function NotificationsPage() {
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 focus:outline-none">
      <h1 className="mb-3 text-xl font-bold tracking-tight text-fg">{m.title}</h1>
      <NotificationList />
    </main>
  );
}
