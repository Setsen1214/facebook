import { scamCopy as m } from "@/lib/i18n/copy/scam";

// Always-visible scam check disclaimer (AC-M3-12): no result is not a "safe" verdict.
export function Disclaimer() {
  return (
    <p role="note" data-testid="scam-disclaimer" className="rounded-lg border border-warning bg-warning-soft p-3 text-sm text-warning-fg">
      {m.disclaimer}
    </p>
  );
}
