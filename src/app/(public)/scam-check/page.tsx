import type { Metadata } from "next";
import Link from "next/link";
import { ScamSearch } from "@/components/features/scam/ScamSearch";
import { Footer } from "@/components/layout/Footer";
import { statsCopy } from "@/lib/i18n/mn/stats";
import { scamCopy as m } from "@/lib/i18n/mn/scam";

// Public /scam-check (spec features M3, AC-M3-11, AC-M3-12): no login needed. Upheld
// reports only, a neutral message when nothing matches, and the disclaimer at all times.
export const metadata: Metadata = { title: m.checkTitle };

export default function ScamCheckPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <main id="main" className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 p-4">
        <Link href="/" className="inline-flex min-h-11 items-center self-start text-blue-800 underline">{statsCopy.back}</Link>
        <h1 className="text-3xl font-bold text-gray-900">{m.checkTitle}</h1>
        <ScamSearch />
        <Link href="/scam-report/new" className="inline-flex min-h-11 items-center self-start font-medium text-blue-800 underline">{m.reportLink}</Link>
      </main>
      <Footer />
    </div>
  );
}
