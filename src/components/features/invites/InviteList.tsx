"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useActionForm } from "@/hooks/useActionForm";
import { invitesCopy as m } from "@/lib/i18n/copy/invites";
import { createInvite } from "@/server/actions/invites.actions";
import type { InviteOverview } from "@/types/invites";
import { CopyButton } from "./CopyButton";

// Invite links with copy buttons and joined counts, plus the create button (AC-M6-01, 02).
export function InviteList({ overview }: { overview: InviteOverview }) {
  const router = useRouter();
  const { formAction, pending, fieldError, formError } = useActionForm(createInvite, { onSuccess: () => router.refresh() });
  const error = fieldError("form") ?? formError;
  const full = overview.links.length >= overview.max;
  return (
    <section className="flex flex-col gap-3">
      <p className="text-sm text-fg-muted">
        {m.used.replace("{n}", String(overview.links.length)).replace("{max}", String(overview.max))}
      </p>
      {overview.links.length === 0 ? (
        <EmptyState title={m.empty} />
      ) : (
        <ul className="flex flex-col gap-2">
          {overview.links.map((l) => (
            <li key={l.id} className="flex flex-col gap-1 rounded border border-line bg-surface p-3">
              <code className="break-all text-sm text-fg">{l.url}</code>
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-fg">{m.joined.replace("{n}", String(l.joined))}</span>
                <CopyButton value={l.url} />
              </span>
            </li>
          ))}
        </ul>
      )}
      <form action={formAction}>
        <Button type="submit" loading={pending} disabled={full || pending}>
          {pending ? m.creating : m.create}
        </Button>
      </form>
      {full ? <p className="text-sm text-fg-muted">{m.limitReached}</p> : null}
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
    </section>
  );
}
