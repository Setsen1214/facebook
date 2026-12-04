import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/features/auth/ForgotPasswordForm";
import { authCopy } from "@/lib/i18n/mn/auth";

export const metadata: Metadata = { title: authCopy.forgotTitle };

export default function ForgotPasswordPage() {
  return (
    <main id="main" className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-gray-900">{authCopy.forgotTitle}</h1>
      <ForgotPasswordForm />
    </main>
  );
}
