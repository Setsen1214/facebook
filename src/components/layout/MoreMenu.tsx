"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ui } from "@/lib/i18n/mn/ui";
import { cn } from "@/lib/utils";
import { isActive } from "@/lib/nav";
import type { NavItem } from "@/types/nav";

const tab = cn(
  "flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-xs",
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-blue-500",
);

// "More" tab of the mobile bar: a disclosure button that opens the remaining links above
// the bar. Escape closes it and returns focus to the button; navigating closes it too.
export function MoreMenu({ items }: { items: NavItem[] }) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [seenPath, setSeenPath] = useState(pathname);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(false);
  }
  const active = items.some((i) => isActive(pathname, i.href));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={cn(tab, active || open ? "font-semibold text-blue-800" : "text-gray-700")}
      >
        <span aria-hidden="true">☰</span>
        {ui.nav.more}
      </button>
      <ul
        id={id}
        aria-label={ui.nav.moreMenu}
        hidden={!open}
        className="absolute inset-x-0 bottom-full border-t border-gray-200 bg-white py-2 shadow-lg"
      >
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              onClick={() => setOpen(false)}
              className={cn(
                "flex min-h-12 items-center gap-3 px-4 text-sm",
                "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-blue-500",
                isActive(pathname, item.href) ? "font-semibold text-blue-800" : "text-gray-900",
              )}
            >
              {item.icon && <span aria-hidden="true">{item.icon}</span>}
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
