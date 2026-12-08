import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/features/admin/AdminLoginForm";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { adminCopy } from "@/lib/i18n/copy/admin";
import { adminLoginStep } from "@/server/services/admin-auth.service";

// /admin/login (public). Staff at AAL1 continue with TOTP; AAL2 staff go to /admin.
export function generateMetadata(): Metadata {
  return { title: adminCopy.loginTitle, robots: { index: false, follow: false } };
}

type Props = { searchParams: Promise<{ expired?: string }> };

export default async function AdminLoginPage({ searchParams }: Props) {
  const [{ expired }, step] = await Promise.all([searchParams, adminLoginStep()]);
  if (step === "done") redirect("/admin");
  return (
    <main id="main" className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-fg">{adminCopy.loginTitle}</h1>
      <FormAlert message={expired === "1" ? adminCopy.expired : null} />
      <AdminLoginForm initialStep={step} />
    </main>
  );
}
