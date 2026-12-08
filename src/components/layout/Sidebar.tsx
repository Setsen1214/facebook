"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { ui } from "@/lib/i18n/copy/ui";
import { cn } from "@/lib/utils";
import { isActive } from "@/lib/nav";
import type { NavItem } from "@/types/nav";

// Desktop navigation (md and up).
export function Sidebar({ items }: { items: NavItem[] }) {
  const pathname = usePathname() ?? "/";
  return (
    <nav aria-label={ui.sideNav} className="hidden w-56 shrink-0 md:block">
      <ul className="sticky top-20 flex flex-col gap-1">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-lg px-3",
                  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring",
                  active ? "bg-primary-soft font-semibold text-link" : "text-fg hover:bg-surface-2",
                )}
              >
                {item.icon && <Icon name={item.icon} />}
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
