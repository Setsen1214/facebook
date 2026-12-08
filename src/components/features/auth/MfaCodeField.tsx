import { Input } from "@/components/ui/Input";
import { mfaCopy } from "@/lib/i18n/copy/mfa";

// Six-digit TOTP code input, tuned for phone keyboards and password-manager autofill.
export function MfaCodeField({ error }: { error?: string }) {
  return (
    <Input label={mfaCopy.codeLabel} name="code" inputMode="numeric" autoComplete="one-time-code"
      pattern="[0-9]{6}" maxLength={6} required error={error} />
  );
}
