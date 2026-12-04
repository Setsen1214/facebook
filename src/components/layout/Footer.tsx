import Link from "next/link";
import { growthCopy } from "@/lib/i18n/mn/growth";

// Site footer (spec features M1 landing): terms, privacy, public stats.
// The scam-check link joins in M3.
const LINKS = [
  { href: "/terms", label: growthCopy.terms },
  { href: "/privacy", label: growthCopy.privacy },
  { href: "/stats", label: growthCopy.stats },
];

export function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-white">
      <nav aria-label={growthCopy.footerNav} className="mx-auto max-w-3xl px-4 py-3">
        <ul className="flex flex-wrap gap-x-4">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="inline-flex min-h-11 items-center text-blue-800 underline">{l.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
