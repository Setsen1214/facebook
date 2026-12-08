import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConsentStep } from "@/components/features/verification/ConsentStep";
import { IdUploadStep } from "@/components/features/verification/IdUploadStep";
import { StatusPanel } from "@/components/features/verification/StatusPanel";
import { verificationCopy as t } from "@/lib/i18n/copy/verification";
import { getStatus } from "@/server/services/verification.service";

// /verify (auth, 16+ Main; AC-M1-30..36). States: not started (consent), draft (upload),
// pending, approved, rejected (reason + resubmit), locked. The proxy keeps teens out.
export function generateMetadata(): Metadata {
  return { title: t.title, robots: { index: false } };
}

export default async function VerifyPage() {
  const status = await getStatus();
  if (!status.ok) redirect("/login");
  const s = status.data;
  return (
    <main id="main" className="px-4 py-4 flex flex-col gap-4">
      <h1 className="text-xl font-bold tracking-tight text-fg">{t.title}</h1>
      {(s.state === "not_started" || s.state === "draft") && <p className="text-fg">{t.intro}</p>}
      <section className="rounded-2xl border border-line bg-surface p-4">
        {s.state === "not_started" ? <ConsentStep /> : s.state === "draft" ? <IdUploadStep /> : <StatusPanel status={s} />}
      </section>
    </main>
  );
}
