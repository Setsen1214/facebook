import type { Metadata } from "next";
import { VerifyEmailPanel } from "@/components/features/auth/VerifyEmailPanel";
import { authCopy } from "@/lib/i18n/mn/auth";

export const metadata: Metadata = { title: authCopy.verifyTitle };

export default function VerifyEmailPage() {
  return (
    <main id="main" className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-gray-900">{authCopy.verifyTitle}</h1>
      <VerifyEmailPanel />
    </main>
  );
}
