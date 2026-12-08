import type { Metadata } from "next";
import Link from "next/link";
import { ParentAcceptForm } from "@/components/features/teen/ParentAcceptForm";
import { Card } from "@/components/ui/Card";
import { formatDate, t } from "@/lib/i18n/format";
import { parentCopy as m } from "@/lib/i18n/copy/teen-parent";
import { getMe } from "@/server/services/me.service";
import { previewParentLink } from "@/server/services/parent-links.service";

// /parent/accept?token= (spec features M5, AC-M5-05..07). Signed out: log in with the
// invited account and open the link again. Signed in: the teen's name and declared
// birthdate (to attest), then accept or reject. Invalid, used or expired: one message.
export function generateMetadata(): Metadata {
  return { title: m.acceptTitle, robots: { index: false } };
}

type Props = { searchParams: Promise<{ token?: string }> };

export default async function ParentAcceptPage({ searchParams }: Props) {
  const token = (await searchParams).token ?? "";
  const me = await getMe();
  const preview = me.ok && token ? await previewParentLink(token) : null;
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-4 p-4 focus:outline-none">
      <h1 className="text-2xl font-bold text-fg">{m.acceptTitle}</h1>
      <Card>
        {!me.ok ? (
          <div className="flex flex-col gap-3">
            <p className="text-fg">{m.loginFirst}</p>
            <Link href="/login" className="inline-flex min-h-11 items-center self-start rounded-lg bg-primary px-4 font-semibold text-white">{m.loginLink}</Link>
          </div>
        ) : !preview?.ok ? (
          <p role="alert" className="text-fg">{preview && !preview.ok ? preview.error.fields?.form ?? m.invalid : m.invalid}</p>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="font-semibold text-fg">{t(m.teen, { name: preview.data.displayName })}</p>
            <p className="text-fg">{t(m.birthdate, { date: formatDate(preview.data.birthdate) })}</p>
            <ParentAcceptForm token={token} />
          </div>
        )}
      </Card>
    </main>
  );
}
