"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useActionForm } from "@/hooks/useActionForm";
import { authCopy, authFields } from "@/lib/i18n/mn/auth";
import { register } from "@/server/actions/auth.actions";
import { BirthdateSelect } from "./BirthdateSelect";
import { ConsentCheckboxes } from "./ConsentCheckboxes";
import { FormAlert } from "./FormAlert";
import { PENDING_EMAIL_KEY } from "./VerifyEmailPanel";

// Register form (AC-M1-02, AC-M1-05, AC-M1-22). The action validates again on the server.

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

export function toRegisterInput(form: FormData) {
  return {
    email: text(form, "email"),
    password: text(form, "password"),
    confirmPassword: text(form, "confirmPassword"),
    displayName: text(form, "displayName"),
    birthdate: text(form, "birthdate"),
    consents: {
      terms: form.get("consents.terms") === "on",
      privacy: form.get("consents.privacy") === "on",
      crossBorder: form.get("consents.crossBorder") === "on",
    },
  };
}

export function RegisterForm() {
  const router = useRouter();
  const f = useActionForm(register, {
    toInput: toRegisterInput,
    onSuccess: (_data, form) => {
      if (form) sessionStorage.setItem(PENDING_EMAIL_KEY, text(form, "email"));
      router.push("/verify-email");
    },
  });

  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3">
      <FormAlert message={f.formError} />
      <Input label={authFields.email} name="email" type="email" autoComplete="email" required
        defaultValue={f.lastValue("email")} error={f.fieldError("email")} />
      <PasswordInput label={authFields.password} name="password" autoComplete="new-password" required showStrength
        error={f.fieldError("password")} />
      <PasswordInput label={authFields.confirmPassword} name="confirmPassword" autoComplete="new-password" required
        error={f.fieldError("confirmPassword")} />
      <Input label={authFields.displayName} name="displayName" autoComplete="nickname" required maxLength={40}
        hint={authCopy.pseudonymHint} defaultValue={f.lastValue("displayName")} error={f.fieldError("displayName")} />
      <BirthdateSelect error={f.fieldError("birthdate")} defaultValue={f.lastValue("birthdate")} />
      <ConsentCheckboxes
        errors={{
          terms: f.fieldError("consents.terms"),
          privacy: f.fieldError("consents.privacy"),
          cross_border: f.fieldError("consents.crossBorder"),
        }}
      />
      <Button type="submit" loading={f.pending} fullWidth>
        {f.pending ? authCopy.pending : authCopy.registerSubmit}
      </Button>
      <Link href="/login" className="text-center text-blue-800 underline">{authCopy.haveAccount}</Link>
    </form>
  );
}
