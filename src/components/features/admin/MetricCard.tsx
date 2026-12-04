import { t } from "@/lib/i18n/format";
import { dashboardCopy as m } from "@/lib/i18n/mn/admin-content";

// One dashboard number with its definition (AC-M2-31). The definition is a keyboard
// friendly disclosure ("tooltip") instead of a hover-only title.
type Props = { label: string; help: string; value: string; testId?: string };

export function MetricCard({ label, help, value, testId }: Props) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-gray-200 bg-white p-3" data-testid={testId}>
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-sm font-medium text-gray-700">{label}</h2>
        <details className="relative">
          <summary aria-label={t(m.helpLabel, { label })}
            className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full text-blue-800 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
            <span aria-hidden="true">ⓘ</span>
          </summary>
          <p className="absolute right-0 z-10 mt-1 w-56 rounded border border-gray-300 bg-white p-2 text-xs text-gray-900 shadow">{help}</p>
        </details>
      </div>
      <p className="text-2xl font-bold text-gray-900" data-testid={testId ? `${testId}-value` : undefined}>{value}</p>
    </div>
  );
}
