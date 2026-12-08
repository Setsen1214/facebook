import { errorMessages } from "@/lib/i18n/copy/errors";
import { adminUsersCopy, sanctionNotice } from "@/lib/i18n/copy/admin-users";
import { formatDate, t } from "@/lib/i18n/format";

// Login message for a suspended or banned account (AC-M2-29 "the user sees the reason"):
// the generic SUSPENDED text, the reason (code label and the staff note) and the end
// date of a suspension. Pure.

type Sanction = { reason_code: string; reason: string | null; ends_at: string | null };

export function sanctionMessage(s: Sanction | null): string {
  if (!s) return errorMessages.SUSPENDED;
  const codes = adminUsersCopy.reasonCodes as Record<string, string>;
  const label = codes[s.reason_code] ?? adminUsersCopy.reasonCodes.other;
  const reason = s.reason ? `${label} — ${s.reason}` : label;
  const parts = [errorMessages.SUSPENDED, t(sanctionNotice.reason, { reason })];
  if (s.ends_at) parts.push(t(sanctionNotice.until, { date: formatDate(s.ends_at) }));
  return parts.join(" ");
}
