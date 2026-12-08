import type { Metadata } from "next";
import { VerifyEmailPanel } from "@/components/features/auth/VerifyEmailPanel";
import { authCopy } from "@/lib/i18n/copy/auth";

export function generateMetadata(): Metadata {
  return { title: authCopy.verifyTitle };
}

export default function VerifyEmailPage() {
  return (
    <main id="main" className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight text-fg">{authCopy.verifyTitle}</h1>
      <VerifyEmailPanel />
    </main>
  );
}
