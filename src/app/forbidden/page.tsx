import type { Metadata } from "next";
import Link from "next/link";
import { adminCopy } from "@/lib/i18n/mn/admin";

// 403 page. The proxy rewrites blocked /admin requests here with status 403 (AC-M1-14).
export const metadata: Metadata = { title: adminCopy.forbiddenTitle, robots: { index: false } };

export default function ForbiddenPage() {
  return (
    <main id="main" className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-gray-900">{adminCopy.forbiddenTitle}</h1>
      <p className="text-gray-900">{adminCopy.forbiddenBody}</p>
      <Link href="/" className="inline-flex min-h-11 items-center text-blue-800 underline">{adminCopy.toHome}</Link>
    </main>
  );
}
