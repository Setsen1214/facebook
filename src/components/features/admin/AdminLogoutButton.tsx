"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { adminCopy } from "@/lib/i18n/copy/admin";
import { adminLogout } from "@/server/actions/admin.actions";

// Ends the admin window and the session, then reloads the admin login page.
export function AdminLogoutButton() {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="secondary"
      size="sm"
      loading={pending}
      onClick={() => start(async () => {
        await adminLogout();
        // Full navigation on purpose: the proxy must see the cleared session cookies.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/admin/login");
      })}
    >
      {adminCopy.logout}
    </Button>
  );
}
