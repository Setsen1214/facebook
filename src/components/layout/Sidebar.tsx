"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ui } from "@/lib/i18n/mn/ui";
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
                  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500",
                  active ? "bg-blue-50 font-semibold text-blue-800" : "text-gray-900 hover:bg-gray-100",
                )}
              >
                {item.icon && <span aria-hidden="true">{item.icon}</span>}
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
