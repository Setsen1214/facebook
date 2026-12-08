"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useUnreadCount } from "@/hooks/useUnreadCount";
import { notificationsCopy } from "@/lib/i18n/copy/dm";
import { t } from "@/lib/i18n/format";
import { ui } from "@/lib/i18n/copy/ui";
import { isActive } from "@/lib/nav";
import type { NavItem } from "@/types/nav";
import { BrandMark } from "./BrandMark";
import { RailLink } from "./RailLink";

// Desktop navigation (md and up): a sticky full-height rail. Icons only up to xl, where the
// labels appear. `footer` holds the account chip at the bottom.
export function SideRail({ items, footer }: { items: NavItem[]; footer?: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const unread = useUnreadCount();
  return (
    <div className="sticky top-0 hidden h-dvh shrink-0 flex-col py-3 md:flex md:w-[72px] xl:w-64">
      <div className="px-2 xl:px-3">
        <BrandMark compact className="xl:hidden" />
        <BrandMark className="hidden xl:inline-flex" />
      </div>
      <nav aria-label={ui.sideNav} className="mt-4 flex-1 px-1.5 xl:px-0">
        <ul className="flex flex-col gap-0.5">
          {items.map((item) => (
            <li key={item.href}>
              {item.href === "/notifications" && unread !== null ? (
                <RailLink item={item} active={isActive(pathname, item.href)} badge={unread}
                  description={t(notificationsCopy.bellLabel, { n: unread })} />
              ) : (
                <RailLink item={item} active={isActive(pathname, item.href)} />
              )}
            </li>
          ))}
        </ul>
      </nav>
      {footer && <div className="px-1.5 xl:px-0">{footer}</div>}
    </div>
  );
}
