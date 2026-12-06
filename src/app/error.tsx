"use client";

import { ErrorView } from "@/components/layout/ErrorView";

// Global error boundary (AC-M6-04): Mongolian 500 without stack (Next 16 props: retry).
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorView error={error} retry={retry} />;
}
