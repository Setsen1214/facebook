"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { invitesCopy as m } from "@/lib/i18n/copy/invites";

// Copies one invite URL (AC-M6-02). The result is announced through a polite live region.
export function CopyButton({ value }: { value: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
  }
  return (
    <span className="inline-flex items-center gap-2">
      <Button type="button" size="sm" variant="secondary" onClick={copy}>
        {state === "copied" ? m.copied : m.copy}
      </Button>
      <span role="status" aria-live="polite" className="text-sm text-danger">
        {state === "failed" ? m.copyFailed : ""}
      </span>
    </span>
  );
}
