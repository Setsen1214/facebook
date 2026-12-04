import type { Metadata } from "next";
import { NotificationList } from "@/components/features/notifications/NotificationList";
import { notificationsCopy as m } from "@/lib/i18n/mn/dm";

// /notifications (spec features M2, AC-M2-17).
export const metadata: Metadata = { title: m.title, robots: { index: false } };

export default function NotificationsPage() {
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-xl px-3 focus:outline-none sm:px-0">
      <h1 className="mb-3 text-xl font-bold text-gray-900">{m.title}</h1>
      <NotificationList />
    </main>
  );
}
