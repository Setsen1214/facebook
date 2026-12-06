import type { Metadata } from "next";
import { systemCopy as m } from "@/lib/i18n/mn/system";

// /offline (AC-M6-04): cached by public/sw.js and served for navigations without network.
// Static, no data, so it works from the cache.
export const metadata: Metadata = { title: m.offlineTitle, robots: { index: false } };

export default function OfflinePage() {
  return (
    <main id="main" className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-bold text-gray-900">{m.offlineTitle}</h1>
      <p className="text-gray-700">{m.offlineBody}</p>
    </main>
  );
}
