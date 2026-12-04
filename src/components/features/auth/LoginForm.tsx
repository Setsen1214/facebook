"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useActionForm } from "@/hooks/useActionForm";
import { authCopy, authErrors, authFields } from "@/lib/i18n/mn/auth";
import { login } from "@/server/actions/auth.actions";
import { FormAlert } from "./FormAlert";
import { PENDING_EMAIL_KEY } from "./VerifyEmailPanel";

// Login form (AC-M1-06, AC-M1-07). Errors are generic; the cooldown shows minutes left.
// The browser never calls Supabase auth directly (AC-M1-08): it posts to the Server Action.

export function LoginForm() {
  const f = useActionForm(login, {
    // Full navigation so the proxy sees the new session cookies.
    onSuccess: (data) => window.location.assign(data.redirectTo),
  });
  const emailError = f.fieldError("email");
  const unconfirmed = emailError === authErrors.emailNotConfirmed;

  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3">
      <FormAlert message={f.formError} />
      <Input label={authFields.email} name="email" type="email" autoComplete="email" required
        defaultValue={f.lastValue("email")} error={emailError} />
      {unconfirmed && (
        <Link
          href="/verify-email"
          onClick={() => sessionStorage.setItem(PENDING_EMAIL_KEY, f.lastValue("email") ?? "")}
          className="text-blue-800 underline"
        >
          {authCopy.resend}
        </Link>
      )}
      <PasswordInput label={authFields.password} name="password" autoComplete="current-password" required
        error={f.fieldError("password")} />
      <div className="flex min-h-11 items-center gap-3">
        <input id="remember" name="remember" type="checkbox" className="size-5 accent-blue-700" />
        <label htmlFor="remember" className="text-sm text-gray-900">{authFields.remember}</label>
      </div>
      <Button type="submit" loading={f.pending} fullWidth>
        {f.pending ? authCopy.pending : authCopy.loginSubmit}
      </Button>
      <Link href="/forgot-password" className="text-center text-blue-800 underline">{authCopy.forgotLink}</Link>
      <Link href="/register" className="text-center text-blue-800 underline">{authCopy.noAccount}</Link>
    </form>
  );
}
