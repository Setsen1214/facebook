"use client";

import Link from "next/link";
import { systemCopy as m } from "@/lib/i18n/mn/system";

// Mongolian 500 view (AC-M6-04) for error.tsx and global-error.tsx. Never shows the message
// or stack; only the server digest, so staff can match the server log.
export function ErrorView({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;
  return (
    <main id="main" className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-5xl font-bold text-gray-600" aria-hidden="true">500</p>
      <h1 className="text-2xl font-bold text-gray-900">{m.errorTitle}</h1>
      <p className="text-gray-700">{m.errorBody}</p>
      {digest ? <p className="text-sm text-gray-600">{m.errorCode.replace("{code}", digest)}</p> : null}
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={retry} className="min-h-11 rounded bg-blue-700 px-4 text-white hover:bg-blue-800">
          {m.retry}
        </button>
        <Link href="/" className="inline-flex min-h-11 items-center rounded border border-gray-400 px-4 text-gray-900">
          {m.home}
        </Link>
      </div>
    </main>
  );
}
