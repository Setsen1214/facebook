import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/features/auth/ResetPasswordForm";
import { authCopy } from "@/lib/i18n/copy/auth";

export function generateMetadata(): Metadata {
  return { title: authCopy.resetTitle };
}

export default function ResetPasswordPage() {
  return (
    <main id="main" className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight text-fg">{authCopy.resetTitle}</h1>
      <ResetPasswordForm />
    </main>
  );
}
