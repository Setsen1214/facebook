import Link from "next/link";
import { systemCopy as m } from "@/lib/i18n/mn/system";

// Global 404 (AC-M6-04): Mongolian message with a link home.
export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-5xl font-bold text-gray-600" aria-hidden="true">404</p>
      <h1 className="text-2xl font-bold text-gray-900">{m.notFoundTitle}</h1>
      <p className="text-gray-700">{m.notFoundBody}</p>
      <Link href="/" className="inline-flex min-h-11 items-center rounded bg-blue-700 px-4 text-white hover:bg-blue-800">
        {m.home}
      </Link>
    </main>
  );
}
