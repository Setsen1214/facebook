import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/features/auth/ResetPasswordForm";
import { authCopy } from "@/lib/i18n/mn/auth";

export const metadata: Metadata = { title: authCopy.resetTitle };

export default function ResetPasswordPage() {
  return (
    <main id="main" className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-gray-900">{authCopy.resetTitle}</h1>
      <ResetPasswordForm />
    </main>
  );
}
