import type { Metadata } from "next";
import Link from "next/link";
import { teenCopy as m } from "@/lib/i18n/mn/teen";

// /teen/coming-soon (AC-M5-01): what /teen and /parent show while the flag is off.
export const metadata: Metadata = { title: m.comingSoonTitle, robots: { index: false } };

export default function ComingSoonPage() {
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center focus:outline-none">
      <h1 className="text-2xl font-bold text-gray-900">{m.comingSoonTitle}</h1>
      <p className="text-gray-800">{m.comingSoonBody}</p>
      <Link href="/" className="inline-flex min-h-11 items-center rounded px-3 font-semibold text-blue-800 underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
        {m.comingSoonHome}
      </Link>
    </main>
  );
}
