"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { authCopy } from "@/lib/i18n/copy/auth";
import { deletionCopy } from "@/lib/i18n/copy/settings";
import { cancelDeletion } from "@/server/actions/auth-account.actions";
import { logout } from "@/server/actions/auth.actions";
import { FormAlert } from "./FormAlert";

// Deletion page actions (AC-M1-20): cancel restores the account; logout ends this session.
// Both Server Actions post to /settings/deletion, the only page a deactivated session may open.
export function CancelDeletionPanel() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const cancel = () =>
    start(async () => {
      const result = await cancelDeletion();
      if (!result.ok) return setError(result.error.message);
      setDone(true);
      // Hard navigation: a soft one could reuse a /settings prefetch (sidebar link) that was
      // taken while the account was deactivated and still redirects to this page.
      window.location.replace("/settings");
    });
  const signOut = () =>
    start(async () => {
      await logout();
      router.replace("/login");
    });

  return (
    <div className="flex flex-col gap-3">
      <FormAlert message={error} />
      <FormAlert tone="success" message={done ? deletionCopy.cancelled : null} />
      <Button onClick={cancel} loading={pending}>{deletionCopy.cancel}</Button>
      <Button variant="secondary" onClick={signOut} disabled={pending}>{authCopy.logout}</Button>
    </div>
  );
}
