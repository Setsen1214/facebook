"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { parentCopy as m } from "@/lib/i18n/mn/teen-parent";
import { respondParentLink } from "@/server/actions/teen.actions";

// Parent acceptance (AC-M5-06, AC-M5-07): accepting needs the birthdate attestation and the
// guardian consent; the DB checks verified, 18+ and the invited email again.
export function ParentAcceptForm({ token }: { token: string }) {
  const router = useRouter();
  const [attest, setAttest] = useState(false);
  const [consent, setConsent] = useState(false);
  const [msg, setMsg] = useState<{ text: string; tone: "error" | "success" } | null>(null);
  const [pending, setPending] = useState(false);

  async function respond(accept: boolean) {
    setPending(true);
    const res = await respondParentLink({ token, accept, attestBirthdate: attest, consent });
    setPending(false);
    if (!res.ok) {
      const f = res.error.fields ?? {};
      return setMsg({ text: f.form ?? f.attestBirthdate ?? f.consent ?? res.error.message, tone: "error" });
    }
    setMsg({ text: accept ? m.accepted : m.rejected, tone: "success" });
    if (accept) router.push("/parent");
  }

  const box = "mt-1 size-5 shrink-0 accent-teal-800";
  return (
    <form onSubmit={(e) => { e.preventDefault(); void respond(true); }} className="flex flex-col gap-3">
      <label className="flex gap-2 text-gray-900">
        <input type="checkbox" className={box} checked={attest} onChange={(e) => setAttest(e.target.checked)} required />
        {m.attest}
      </label>
      <label className="flex gap-2 text-gray-900">
        <input type="checkbox" className={box} checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
        {m.consent}
      </label>
      <FormAlert message={msg?.text} tone={msg?.tone} />
      <div className="flex gap-2">
        <Button type="submit" loading={pending}>{m.accept}</Button>
        <Button type="button" variant="secondary" disabled={pending} onClick={() => void respond(false)}>{m.reject}</Button>
      </div>
    </form>
  );
}
