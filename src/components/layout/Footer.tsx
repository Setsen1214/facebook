import Link from "next/link";
import { growthCopy } from "@/lib/i18n/copy/growth";
import { scamCopy } from "@/lib/i18n/copy/scam";

// Site footer (spec features M1 landing): terms, privacy, public stats and, since M3,
// the public scam check.
const links = () => [
  { href: "/terms", label: growthCopy.terms },
  { href: "/privacy", label: growthCopy.privacy },
  { href: "/stats", label: growthCopy.stats },
  { href: "/scam-check", label: scamCopy.checkTitle },
];

export function Footer() {
  return (
    <footer className="border-t border-line">
      <nav aria-label={growthCopy.footerNav} className="mx-auto max-w-6xl px-4 py-4">
        <ul className="flex flex-wrap justify-center gap-x-5 text-sm">
          {links().map((l) => (
            <li key={l.href}>
              <Link href={l.href} prefetch={false} className="inline-flex min-h-11 items-center text-fg-subtle hover:text-fg hover:underline">{l.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
