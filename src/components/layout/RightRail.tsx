import Link from "next/link";
import { PrefsPanel } from "@/components/features/prefs/PrefsPanel";
import { growthCopy } from "@/lib/i18n/copy/growth";
import { prefsCopy } from "@/lib/i18n/copy/prefs";
import { SearchBox } from "./SearchBox";

// Wide screens only (lg and up): search, a short "why verified" note, display settings and
// the footer links. Sticky, so it stays in view while the feed scrolls.
export function RightRail({ showSearch = true }: { showSearch?: boolean }) {
  const links = [
    { href: "/terms", label: growthCopy.terms },
    { href: "/privacy", label: growthCopy.privacy },
    { href: "/stats", label: growthCopy.stats },
  ];
  return (
    <aside className="sticky top-0 hidden h-dvh w-80 shrink-0 flex-col gap-4 overflow-y-auto overscroll-contain py-3 lg:flex">
      {showSearch && <SearchBox />}
      <section className="rounded-2xl bg-surface p-5 shadow-sm">
        <h2 className="text-base font-bold tracking-tight text-fg">{prefsCopy.whyTitle}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{prefsCopy.whyBody}</p>
      </section>
      <section className="rounded-2xl bg-surface p-5 shadow-sm">
        <h2 className="mb-3 text-base font-bold tracking-tight text-fg">{prefsCopy.title}</h2>
        <PrefsPanel />
      </section>
      <nav aria-label={growthCopy.footerNav} className="px-2">
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-fg-subtle">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} prefetch={false} className="inline-flex min-h-8 items-center hover:underline">{l.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
