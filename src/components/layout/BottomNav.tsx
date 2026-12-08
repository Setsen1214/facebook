"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { ui } from "@/lib/i18n/copy/ui";
import { cn } from "@/lib/utils";
import { isActive } from "@/lib/nav";
import type { NavItem } from "@/types/nav";
import { MoreMenu } from "./MoreMenu";

// Mobile tab bar (hidden from md up, where the Sidebar takes over). At most five tabs:
// the main links plus "More" when there are further links.
export function BottomNav({ items, more = [] }: { items: NavItem[]; more?: NavItem[] }) {
  const pathname = usePathname() ?? "/";
  return (
    <nav aria-label={ui.mainNav} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <ul className="relative mx-auto flex max-w-lg justify-around">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 text-[11px]",
                  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ring/40",
                  active ? "font-semibold text-fg" : "font-medium text-fg-subtle",
                )}
              >
                {item.icon && <Icon name={item.icon} size={24} strong={active} />}
                {item.label}
              </Link>
            </li>
          );
        })}
        {more.length > 0 && (
          <li className="flex-1">
            <MoreMenu items={more} />
          </li>
        )}
      </ul>
    </nav>
  );
}
