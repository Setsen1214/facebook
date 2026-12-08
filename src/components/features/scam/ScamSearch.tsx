"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useScamCheck } from "@/hooks/useScamCheck";
import { scamCopy as m } from "@/lib/i18n/copy/scam";
import { Disclaimer } from "./Disclaimer";
import { ScamResults } from "./ScamResults";

// Scam check search (AC-M3-12): one box for a username, a phone number or a /u/<handle>
// link. The disclaimer is always visible, before and after a search.
export function ScamSearch() {
  const [q, setQ] = useState("");
  const { state, search } = useScamCheck();
  return (
    <div className="flex flex-col gap-4">
      <form role="search" className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={(e) => { e.preventDefault(); void search(q.trim()); }}>
        <div className="flex-1">
          <Input label={m.searchLabel} name="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={200} autoComplete="off"
            error={state.status === "error" ? state.fields?.q : undefined} />
        </div>
        <Button type="submit" loading={state.status === "loading"}>{m.search}</Button>
      </form>
      <Disclaimer />
      {state.status === "error" && !state.fields?.q && <p role="alert" className="text-danger">{state.message}</p>}
      {state.status === "done" && <ScamResults matches={state.result.matches} />}
    </div>
  );
}
