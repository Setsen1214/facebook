"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { Input } from "@/components/ui/Input";
import { useApiList } from "@/hooks/useApiList";
import { adminUsersCopy as m } from "@/lib/i18n/mn/admin-users";
import type { AdminUserRow } from "@/types/admin";

// Admin user search (AC-M2-29): handle, name or the full email; results through the shared
// cursor list (GET /api/admin/users). Rows show status, role and verification only.
export function UserSearch() {
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | undefined>();
  const list = useApiList<AdminUserRow>("/admin/users", { q }, { enabled: q.length >= 2 });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    if (value.length < 2 || value.length > 80) return setError(m.queryInvalid);
    setError(undefined);
    setQ(value);
  }

  return (
    <div className="flex flex-col gap-4">
      <form role="search" onSubmit={submit} noValidate className="flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1"><Input label={m.searchLabel} name="q" type="search" hint={m.searchHint} error={error} maxLength={80} autoComplete="off" /></div>
        <Button type="submit">{m.searchSubmit}</Button>
      </form>
      {q.length < 2 ? (
        <p className="text-gray-700">{m.startHint}</p>
      ) : (
        <InfiniteList list={list} label={m.title} pullToRefresh={false} empty={<EmptyState title={m.noResults} />} renderItem={(u) => <UserRow user={u} />} />
      )}
    </div>
  );
}

function UserRow({ user: u }: { user: AdminUserRow }) {
  return (
    <Link href={`/admin/users/${u.id}`} data-testid="user-row"
      className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-gray-200 bg-white p-3 text-sm text-gray-900 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
      <span className="font-semibold">{u.displayName}</span>
      <span className="text-gray-700">@{u.handle}</span>
      <span>{m.statuses[u.status]}</span>
      <span>{m.roles[u.role]}</span>
      <span>{m.columns.verified}: {u.verified ? m.yes : m.no}</span>
    </Link>
  );
}
