import type { Metadata } from "next";
import { RegisterForm } from "@/components/features/auth/RegisterForm";
import { authCopy } from "@/lib/i18n/copy/auth";

export function generateMetadata(): Metadata {
  return { title: authCopy.registerTitle };
}

export default function RegisterPage() {
  return (
    <main id="main" className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight text-fg">{authCopy.registerTitle}</h1>
      <RegisterForm />
    </main>
  );
}
