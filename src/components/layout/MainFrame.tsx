import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { NotificationBell } from "@/components/features/notifications/NotificationBell";
import { ui } from "@/lib/i18n/mn/ui";
import type { Me } from "@/types/me";
import { navFor } from "@/lib/nav";
import { BottomNav } from "./BottomNav";
import { Header } from "./Header";
import { OfflineBanner } from "./OfflineBanner";
import { Sidebar } from "./Sidebar";

// Main-space frame (mobile first): header, offline banner, side navigation on desktop
// and bottom tabs on mobile. Pages render their own <main id="main"> (skip-link target).
// A teen-space account (it may open /settings) gets the minimal teen links and no bell.
export function MainFrame({ me, actions, children }: { me: Me; actions?: ReactNode; children: ReactNode }) {
  const nav = navFor(me, ui.nav);
  const teen = me.space === "teen";
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Header
        actions={
          <>
            {actions}
            {!teen && <NotificationBell initial={me.unreadNotifications} />}
            {!teen && me.handle && (
              <Link href={`/u/${me.handle}`} className="rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
                <Avatar name={me.displayName || "?"} src={me.avatarUrl} size="sm" />
              </Link>
            )}
          </>
        }
      />
      <OfflineBanner />
      <div className="mx-auto flex w-full max-w-5xl flex-1 gap-6 px-0 py-4 sm:px-4">
        <Sidebar items={nav.all} />
        <div className="min-w-0 flex-1 pb-20 md:pb-4">{children}</div>
      </div>
      <BottomNav items={nav.bar} more={nav.more} />
    </div>
  );
}
