import Link from "next/link";
import { useId, type ReactNode } from "react";
import { verificationCopy as t } from "@/lib/i18n/mn/verification";

// A create control shown disabled with the reason and a link to /verify (AC-M1-29 UI).
// `children` is the control's label (for example "Нийтлэх"). useId keeps the hint id
// unique when several locked controls share a page.
export function LockedAction({ children, hint = t.lockedActionHint }: { children: ReactNode; hint?: string }) {
  const hintId = useId();
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        disabled
        aria-describedby={hintId}
        className="inline-flex min-h-11 min-w-11 cursor-not-allowed items-center justify-center rounded-lg bg-gray-200 px-4 font-medium text-gray-700"
      >
        {children}
      </button>
      <p id={hintId} className="text-sm text-gray-700">
        {hint}{" "}
        <Link href="/verify" className="font-medium text-blue-800 underline underline-offset-2">
          {t.lockedActionLink}
        </Link>
      </p>
    </div>
  );
}
