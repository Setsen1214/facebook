import { formatDateTime } from "@/lib/i18n/format";
import { adminUsersCopy as m } from "@/lib/i18n/mn/admin-users";
import type { SanctionView } from "@/types/admin";

// A user's sanctions, newest first (AC-M2-29). State in text: in force or lifted.
export function SanctionList({ items, activeId }: { items: SanctionView[]; activeId: string | null }) {
  if (items.length === 0) return <p className="text-sm text-gray-700">{m.noSanctions}</p>;
  return (
    <ul className="flex flex-col gap-2 text-sm text-gray-900">
      {items.map((s) => (
        <li key={s.id} className="rounded border border-gray-200 bg-white p-2">
          <span className="font-semibold">{m.kinds[s.kind]}</span> · {m.reasonCodes[s.reasonCode]}
          {s.reason && <span className="whitespace-pre-wrap break-words"> — {s.reason}</span>}
          <span className="block text-gray-700">
            <time dateTime={s.startsAt}>{formatDateTime(s.startsAt)}</time>
            {" · "}{m.until}: {s.endsAt ? <time dateTime={s.endsAt}>{formatDateTime(s.endsAt)}</time> : m.forever}
            {" · "}{s.id === activeId ? m.active : s.liftedAt ? m.lifted : ""}
          </span>
        </li>
      ))}
    </ul>
  );
}
