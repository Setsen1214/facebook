import { ui } from "@/lib/i18n/copy/ui";

/** First focusable element on every page; jumps to <main id="main">. */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2 focus:shadow-lg focus:ring-4 focus:ring-ring/40"
    >
      {ui.skipToContent}
    </a>
  );
}
