import type { Metadata } from "next";
import Link from "next/link";
import { StatsPanel } from "@/components/features/growth/StatsPanel";
import { Footer } from "@/components/layout/Footer";
import { statsCopy } from "@/lib/i18n/copy/stats";

// Public `/stats` (spec features M1, AC-M1-26): live totals, no login needed.
export function generateMetadata(): Metadata {
  return { title: statsCopy.title };
}

export default function StatsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <main id="main" className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4">
        <Link href="/" className="self-start inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">{statsCopy.back}</Link>
        <h1 className="text-3xl font-bold text-fg">{statsCopy.title}</h1>
        <p className="text-fg">{statsCopy.intro}</p>
        <StatsPanel />
      </main>
      <Footer />
    </div>
  );
}
