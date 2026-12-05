import { scamCopy as m } from "@/lib/i18n/mn/scam";

// Always-visible scam check disclaimer (AC-M3-12): no result is not a "safe" verdict.
export function Disclaimer() {
  return (
    <p role="note" data-testid="scam-disclaimer" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
      {m.disclaimer}
    </p>
  );
}
