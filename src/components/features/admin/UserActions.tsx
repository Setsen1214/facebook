"use client";

import { useRouter } from "next/navigation";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { useActionForm } from "@/hooks/useActionForm";
import { adminUsersCopy as m } from "@/lib/i18n/mn/admin-users";
import { setUserRole, unbanUser } from "@/server/actions/admin-users.actions";
import type { Role } from "@/types/auth";
import { SanctionForm } from "./SanctionForm";

// Admin actions on one user (AC-M2-29): role, suspend/ban, unban. Never on oneself (the
// server refuses too). Every action writes an audit row on the server.
type Props = { userId: string; role: Role; sanctioned: boolean; isSelf: boolean };
const section = "flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4";

export function UserActions({ userId, role, sanctioned, isSelf }: Props) {
  const router = useRouter();
  const refresh = () => router.refresh();
  const roleForm = useActionForm(setUserRole, { onSuccess: refresh });
  const unban = useActionForm(unbanUser, { onSuccess: refresh });
  if (isSelf) return <p className="rounded bg-amber-100 p-3 text-amber-950">{m.selfNote}</p>;
  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby="role-title" className={section}>
        <h2 id="role-title" className="font-semibold text-gray-900">{m.roleSection}</h2>
        <form action={roleForm.formAction} noValidate className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="userId" value={userId} />
          <FormAlert message={roleForm.formError} />
          <label htmlFor="role" className="sr-only">{m.columns.role}</label>
          <select id="role" name="role" defaultValue={role} className="min-h-11 rounded-lg border border-gray-500 bg-white px-3 text-gray-900">
            {(["user", "moderator", "admin"] as const).map((r) => <option key={r} value={r}>{m.roles[r]}</option>)}
          </select>
          <Button type="submit" variant="secondary" loading={roleForm.pending}>{m.roleSubmit}</Button>
        </form>
      </section>
      <section aria-labelledby="sanction-title" className={section}>
        <h2 id="sanction-title" className="font-semibold text-gray-900">{m.sanctionSection}</h2>
        <SanctionForm userId={userId} onDone={refresh} />
      </section>
      {sanctioned && (
        <section aria-labelledby="unban-title" className={section}>
          <h2 id="unban-title" className="font-semibold text-gray-900">{m.unbanSection}</h2>
          <form action={unban.formAction} noValidate className="flex flex-col gap-3">
            <input type="hidden" name="userId" value={userId} />
            <FormAlert message={unban.formError} />
            <Textarea label={m.reason} name="reason" required maxLength={500} rows={2} error={unban.fieldError("reason")} />
            <Button type="submit" loading={unban.pending}>{m.unbanSubmit}</Button>
          </form>
        </section>
      )}
    </div>
  );
}
