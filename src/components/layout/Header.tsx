import Link from "next/link";
import type { ReactNode } from "react";
import { site } from "@/config/site";
import { ui } from "@/lib/i18n/mn/ui";

// Top bar with a skip link (first focusable element on every page).
export function Header({ actions }: { actions?: ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-white focus:p-2 focus:ring-4 focus:ring-blue-500"
      >
        {ui.skipToContent}
      </a>
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded text-xl font-bold text-blue-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500"
        >
          {site.name}
        </Link>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
