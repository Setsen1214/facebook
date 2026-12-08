import type { Metadata } from "next";
import Link from "next/link";
import { teenCopy as m } from "@/lib/i18n/copy/teen";

// /teen/coming-soon (AC-M5-01): what /teen and /parent show while the flag is off.
export function generateMetadata(): Metadata {
  return { title: m.comingSoonTitle, robots: { index: false } };
}

export default function ComingSoonPage() {
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center focus:outline-none">
      <h1 className="text-xl font-bold tracking-tight text-fg">{m.comingSoonTitle}</h1>
      <p className="text-fg">{m.comingSoonBody}</p>
      <Link href="/" className="inline-flex min-h-11 items-center rounded px-3 font-semibold text-link underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring">
        {m.comingSoonHome}
      </Link>
    </main>
  );
}
