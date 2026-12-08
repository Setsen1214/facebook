import { t } from "@/lib/i18n/format";
import { dashboardCopy as m } from "@/lib/i18n/copy/admin-content";

// One dashboard number with its definition (AC-M2-31). The definition is a keyboard
// friendly disclosure ("tooltip") instead of a hover-only title.
type Props = { label: string; help: string; value: string; testId?: string };

export function MetricCard({ label, help, value, testId }: Props) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-3" data-testid={testId}>
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-sm font-medium text-fg-muted">{label}</h2>
        <details className="relative">
          <summary aria-label={t(m.helpLabel, { label })}
            className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full text-link hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring">
            <span aria-hidden="true">ⓘ</span>
          </summary>
          <p className="absolute right-0 z-10 mt-1 w-56 rounded border border-line bg-surface p-2 text-xs text-fg shadow">{help}</p>
        </details>
      </div>
      <p className="text-2xl font-bold text-fg" data-testid={testId ? `${testId}-value` : undefined}>{value}</p>
    </div>
  );
}
