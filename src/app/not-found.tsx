import Link from "next/link";
import { systemCopy as m } from "@/lib/i18n/copy/system";

// Global 404 (AC-M6-04): Mongolian message with a link home.
export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-5xl font-bold text-fg-muted" aria-hidden="true">404</p>
      <h1 className="text-2xl font-bold text-fg">{m.notFoundTitle}</h1>
      <p className="text-fg-muted">{m.notFoundBody}</p>
      <Link href="/" className="inline-flex min-h-11 items-center rounded bg-primary px-4 text-white hover:bg-primary-hover">
        {m.home}
      </Link>
    </main>
  );
}
