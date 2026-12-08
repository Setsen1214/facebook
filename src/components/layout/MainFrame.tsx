import Link from "next/link";
import type { ReactNode } from "react";
import { NotificationBell } from "@/components/features/notifications/NotificationBell";
import { UnreadProvider } from "@/components/features/notifications/UnreadProvider";
import { Avatar } from "@/components/ui/Avatar";
import { ui } from "@/lib/i18n/copy/ui";
import { navFor } from "@/lib/nav";
import type { Me } from "@/types/me";
import { AccountChip } from "./AccountChip";
import { BottomNav } from "./BottomNav";
import { MobileTopBar } from "./MobileTopBar";
import { RightRail } from "./RightRail";
import { SideRail } from "./SideRail";
import { SkipLink } from "./SkipLink";

// Main-space frame. Desktop: side rail, centre column, right rail (lg+). Mobile: top bar and
// bottom tabs. Pages render their own <main id="main"> (skip-link target).
// A teen-space account (it may open /settings) gets the minimal teen links and no bell.
export function MainFrame({ me, actions, children }: { me: Me; actions?: ReactNode; children: ReactNode }) {
  const nav = navFor(me, ui.nav);
  const teen = me.space === "teen";
  const frame = (
    <div className="min-h-dvh bg-canvas">
      <SkipLink />
      <MobileTopBar
        actions={
          <>
            {actions}
            {!teen && <NotificationBell />}
            {!teen && me.handle && (
              <Link href={`/u/${me.handle}`} className="rounded-full p-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">
                <Avatar name={me.displayName || "?"} src={me.avatarUrl} size="sm" />
              </Link>
            )}
          </>
        }
      />
      <div className="mx-auto flex w-full max-w-[1280px] justify-center gap-0 md:gap-5 md:px-3 xl:gap-8">
        <SideRail items={nav.all} footer={<AccountChip me={me} />} />
        <div className="min-w-0 w-full max-w-[680px] flex-1 pb-24 md:pb-10 md:pt-3">
          <div className="min-h-[calc(100dvh-1.5rem)] border border-transparent bg-surface md:rounded-2xl md:shadow-sm">{children}</div>
        </div>
        <RightRail />
      </div>
      <BottomNav items={nav.bar} more={nav.more} />
    </div>
  );
  return teen ? frame : <UnreadProvider initial={me.unreadNotifications}>{frame}</UnreadProvider>;
}
