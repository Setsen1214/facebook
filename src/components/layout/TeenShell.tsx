import type { ReactNode } from "react";
import { teenCopy as m } from "@/lib/i18n/mn/teen";
import type { NavItem } from "@/types/nav";
import { BottomNav } from "./BottomNav";
import { Header } from "./Header";
import { OfflineBanner } from "./OfflineBanner";
import { Sidebar } from "./Sidebar";

// Teen-space frame (spec features M5 UX): visibly different from Main (teal band and
// background), its own five links (the mobile bar holds at most five), no Main links, no
// bell. Pages render their own <main id="main">.

export const TEEN_NAV: NavItem[] = [
  { href: "/teen", label: m.nav.home, icon: "🏠" },
  { href: "/teen/friends", label: m.nav.friends, icon: "🤝" },
  { href: "/teen/groups", label: m.nav.groups, icon: "👥" },
  { href: "/teen/messages", label: m.nav.messages, icon: "✉" },
  { href: "/teen/profile", label: m.nav.profile, icon: "🙂" },
];

export function TeenShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-teal-50">
      <Header />
      <p className="bg-teal-800 px-4 py-1 text-center text-sm font-semibold text-white">{m.spaceName}</p>
      <OfflineBanner />
      <div className="mx-auto flex w-full max-w-5xl flex-1 gap-6 px-0 py-4 sm:px-4">
        <Sidebar items={TEEN_NAV} />
        <div className="min-w-0 flex-1 pb-20 md:pb-4">{children}</div>
      </div>
      <BottomNav items={TEEN_NAV} />
    </div>
  );
}
