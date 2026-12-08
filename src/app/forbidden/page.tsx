import type { Metadata } from "next";
import Link from "next/link";
import { adminCopy } from "@/lib/i18n/copy/admin";

// 403 page. The proxy rewrites blocked /admin requests here with status 403 (AC-M1-14).
export function generateMetadata(): Metadata {
  return { title: adminCopy.forbiddenTitle, robots: { index: false } };
}

export default function ForbiddenPage() {
  return (
    <main id="main" className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-fg">{adminCopy.forbiddenTitle}</h1>
      <p className="text-fg">{adminCopy.forbiddenBody}</p>
      <Link href="/" className="inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">{adminCopy.toHome}</Link>
    </main>
  );
}
