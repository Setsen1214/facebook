"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { ui } from "@/lib/i18n/copy/ui";
import { cn } from "@/lib/utils";
import { isActive } from "@/lib/nav";
import type { NavItem } from "@/types/nav";

const tab = cn(
  "flex min-h-14 w-full flex-col items-center justify-center gap-1 text-[11px]",
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ring/40",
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
        className={cn(tab, active || open ? "font-semibold text-fg" : "font-medium text-fg-subtle")}
      >
        <Icon name="menu" size={24} strong={active || open} />
        {ui.nav.more}
      </button>
      <ul
        id={id}
        aria-label={ui.nav.moreMenu}
        hidden={!open}
        className="absolute inset-x-2 bottom-full mb-2 overscroll-contain rounded-2xl border border-transparent bg-surface p-1.5 shadow-lg"
      >
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              onClick={() => setOpen(false)}
              className={cn(
                "flex min-h-12 items-center gap-3 rounded-xl px-3 text-[15px]",
                "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ring/40",
                isActive(pathname, item.href) ? "bg-surface-2 font-semibold text-fg" : "font-medium text-fg",
              )}
            >
              {item.icon && <Icon name={item.icon} size={22} />}
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
