import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/features/auth/ForgotPasswordForm";
import { authCopy } from "@/lib/i18n/copy/auth";

export function generateMetadata(): Metadata {
  return { title: authCopy.forgotTitle };
}

export default function ForgotPasswordPage() {
  return (
    <main id="main" className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight text-fg">{authCopy.forgotTitle}</h1>
      <ForgotPasswordForm />
    </main>
  );
}
