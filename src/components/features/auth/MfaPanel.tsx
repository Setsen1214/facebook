"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { mfaCopy } from "@/lib/i18n/mn/mfa";
import { disableMfa } from "@/server/actions/mfa.actions";
import type { MfaStep } from "@/server/services/mfa.service";
import { FormAlert } from "./FormAlert";
import { MfaChallenge } from "./MfaChallenge";
import { MfaEnroll } from "./MfaEnroll";

// Optional TOTP for users (Q22); staff cannot turn it off (AC-M1-15). Turning it off needs
// an AAL2 session, so a session at AAL1 first answers a challenge.
const HERE = "/settings/security";

export function MfaPanel({ step, staff }: { step: MfaStep; staff: boolean }) {
  const [enrolling, setEnrolling] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: "error" | "success" } | null>(null);
  const [pending, start] = useTransition();
  const on = step !== "enroll";

  const turnOff = () =>
    start(async () => {
      const r = await disableMfa();
      if (r.ok) window.location.reload();
      else setMessage({ text: r.error.message, tone: "error" });
    });

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-gray-900" role="status">{on ? mfaCopy.panelOn : mfaCopy.panelOff}</p>
      <FormAlert message={message?.text} tone={message?.tone} />
      {!on && !enrolling && <Button onClick={() => setEnrolling(true)}>{mfaCopy.enable}</Button>}
      {!on && enrolling && <MfaEnroll next={HERE} />}
      {on && step === "challenge" && <MfaChallenge next={HERE} />}
      {on && step === "done" && !staff && (
        <Button variant="danger" loading={pending} onClick={turnOff}>{mfaCopy.disable}</Button>
      )}
    </div>
  );
}
