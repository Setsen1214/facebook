import type { Metadata } from "next";
import Link from "next/link";
import { ScamSearch } from "@/components/features/scam/ScamSearch";
import { Footer } from "@/components/layout/Footer";
import { statsCopy } from "@/lib/i18n/copy/stats";
import { scamCopy as m } from "@/lib/i18n/copy/scam";

// Public /scam-check (spec features M3, AC-M3-11, AC-M3-12): no login needed. Upheld
// reports only, a neutral message when nothing matches, and the disclaimer at all times.
export function generateMetadata(): Metadata {
  return { title: m.checkTitle };
}

export default function ScamCheckPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <main id="main" className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 p-4">
        <Link href="/" className="self-start inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">{statsCopy.back}</Link>
        <h1 className="text-3xl font-bold text-fg">{m.checkTitle}</h1>
        <ScamSearch />
        <Link href="/scam-report/new" className="self-start inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">{m.reportLink}</Link>
      </main>
      <Footer />
    </div>
  );
}
