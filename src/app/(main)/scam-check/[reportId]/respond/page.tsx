import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { RespondForm } from "@/components/features/scam/RespondForm";
import { scamCopy as m } from "@/lib/i18n/copy/scam";

// /scam-check/[reportId]/respond (spec features M3, AC-M3-13): login only. The server
// function accepts it only from the accused on an upheld report; others get FORBIDDEN.
type Props = { params: Promise<{ reportId: string }> };

export function generateMetadata(): Metadata {
  return { title: m.respondTitle, robots: { index: false } };
}

export default async function RespondPage({ params }: Props) {
  const { reportId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(reportId)) notFound();
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 focus:outline-none">
      <h1 className="mb-3 text-xl font-bold tracking-tight text-fg">{m.respondTitle}</h1>
      <Card><RespondForm reportId={reportId} /></Card>
    </main>
  );
}
