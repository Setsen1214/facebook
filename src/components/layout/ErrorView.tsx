"use client";

import Link from "next/link";
import { systemCopy as m } from "@/lib/i18n/copy/system";

// Mongolian 500 view (AC-M6-04) for error.tsx and global-error.tsx. Never shows the message
// or stack; only the server digest, so staff can match the server log.
export function ErrorView({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;
  return (
    <main id="main" className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-5xl font-bold text-fg-muted" aria-hidden="true">500</p>
      <h1 className="text-2xl font-bold text-fg">{m.errorTitle}</h1>
      <p className="text-fg-muted">{m.errorBody}</p>
      {digest ? <p className="text-sm text-fg-muted">{m.errorCode.replace("{code}", digest)}</p> : null}
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={retry} className="min-h-11 rounded bg-primary px-4 text-white hover:bg-primary-hover">
          {m.retry}
        </button>
        <Link href="/" className="inline-flex min-h-11 items-center rounded border border-line-strong px-4 text-fg">
          {m.home}
        </Link>
      </div>
    </main>
  );
}
