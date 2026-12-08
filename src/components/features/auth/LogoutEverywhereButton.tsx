"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { authCopy } from "@/lib/i18n/copy/auth";
import { logoutEverywhere } from "@/server/actions/auth.actions";

// Revokes every session of the user, on every device (AC-M1-10), then goes to /login.
export function LogoutEverywhereButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="secondary"
      loading={pending}
      onClick={() =>
        start(async () => {
          await logoutEverywhere();
          router.replace("/login");
        })
      }
    >
      {authCopy.logoutEverywhere}
    </Button>
  );
}
