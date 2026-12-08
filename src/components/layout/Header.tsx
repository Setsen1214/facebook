import Link from "next/link";
import type { ReactNode } from "react";
import { site } from "@/config/site";
import { ui } from "@/lib/i18n/copy/ui";

// Top bar with a skip link (first focusable element on every page).
export function Header({ actions }: { actions?: ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-surface focus:p-2 focus:ring-4 focus:ring-ring"
      >
        {ui.skipToContent}
      </a>
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded text-xl font-bold text-link focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
        >
          {site.name}
        </Link>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
