"use client";

import { ErrorView } from "@/components/layout/ErrorView";
import { systemCopy as m } from "@/lib/i18n/copy/system";
import "./globals.css";

// Errors in the root layout (AC-M6-04): own <html> and <body>, Mongolian, no stack.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="mn">
      <body className="min-h-screen antialiased">
        <title>{m.errorTitle}</title>
        <ErrorView error={error} retry={retry} />
      </body>
    </html>
  );
}
