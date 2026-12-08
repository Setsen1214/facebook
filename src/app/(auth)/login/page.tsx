import type { Metadata } from "next";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { LoginForm } from "@/components/features/auth/LoginForm";
import { authCopy } from "@/lib/i18n/copy/auth";

export function generateMetadata(): Metadata {
  return { title: authCopy.loginTitle };
}

type Props = { searchParams: Promise<{ link?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const { link } = await searchParams;
  return (
    <main id="main" className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight text-fg">{authCopy.loginTitle}</h1>
      <FormAlert message={link === "invalid" ? authCopy.callbackFailed : null} />
      <LoginForm />
    </main>
  );
}
