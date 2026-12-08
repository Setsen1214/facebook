import type { ReactNode } from "react";
import { teenCopy as m } from "@/lib/i18n/copy/teen";
import type { NavItem } from "@/types/nav";
import { BottomNav } from "./BottomNav";
import { MobileTopBar } from "./MobileTopBar";
import { SideRail } from "./SideRail";
import { SkipLink } from "./SkipLink";

// Teen-space frame (spec features M5 UX): visibly different from Main (teal band and tint),
// its own five links (the mobile bar holds at most five), no Main links, no bell.
// Pages render their own <main id="main">.
export const teenNav = (): NavItem[] => [
  { href: "/teen", label: m.nav.home, icon: "home" },
  { href: "/teen/friends", label: m.nav.friends, icon: "user-plus" },
  { href: "/teen/groups", label: m.nav.groups, icon: "users" },
  { href: "/teen/messages", label: m.nav.messages, icon: "mail" },
  { href: "/teen/profile", label: m.nav.profile, icon: "smile" },
];

export function TeenShell({ children }: { children: ReactNode }) {
  const nav = teenNav();
  return (
    <div className="min-h-dvh bg-teen-soft">
      <SkipLink />
      <p className="bg-teen px-4 py-1.5 text-center text-sm font-semibold text-white">{m.spaceName}</p>
      <MobileTopBar />
      <div className="mx-auto flex w-full max-w-[1100px] justify-center gap-0 md:gap-5 md:px-3 xl:gap-8">
        <SideRail items={nav} />
        <div className="min-w-0 w-full max-w-[680px] flex-1 pb-24 md:pb-10 md:pt-3">
          <div className="min-h-[calc(100dvh-1.5rem)] border border-transparent bg-surface md:rounded-2xl md:shadow-sm">{children}</div>
        </div>
      </div>
      <BottomNav items={nav} />
    </div>
  );
}
