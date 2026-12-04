import type { Metadata } from "next";
import { RegisterForm } from "@/components/features/auth/RegisterForm";
import { authCopy } from "@/lib/i18n/mn/auth";

export const metadata: Metadata = { title: authCopy.registerTitle };

export default function RegisterPage() {
  return (
    <main id="main" className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-gray-900">{authCopy.registerTitle}</h1>
      <RegisterForm />
    </main>
  );
}
