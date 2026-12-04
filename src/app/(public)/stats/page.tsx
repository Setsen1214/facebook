import type { Metadata } from "next";
import Link from "next/link";
import { StatsPanel } from "@/components/features/growth/StatsPanel";
import { Footer } from "@/components/layout/Footer";
import { statsCopy } from "@/lib/i18n/mn/stats";

// Public `/stats` (spec features M1, AC-M1-26): live totals, no login needed.
export const metadata: Metadata = { title: statsCopy.title };

export default function StatsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <main id="main" className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4">
        <Link href="/" className="inline-flex min-h-11 items-center self-start text-blue-800 underline">{statsCopy.back}</Link>
        <h1 className="text-3xl font-bold text-gray-900">{statsCopy.title}</h1>
        <p className="text-gray-800">{statsCopy.intro}</p>
        <StatsPanel />
      </main>
      <Footer />
    </div>
  );
}
