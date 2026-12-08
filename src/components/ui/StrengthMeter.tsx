import { authCopy } from "@/lib/i18n/copy/auth";
import { passwordStrength, type PasswordStrength } from "@/lib/password-strength";
import { cn } from "@/lib/utils";

// Password strength meter (AC-M1-05). Text plus bar, so colour is never the only signal.
// The level text is announced politely while the user types.

const LEVELS: Record<PasswordStrength, { filled: number; color: string }> = {
  weak: { filled: 1, color: "bg-danger" },
  ok: { filled: 2, color: "bg-warning" },
  strong: { filled: 3, color: "bg-success" },
};

export type StrengthMeterProps = { password: string; id?: string };

export function StrengthMeter({ password, id }: StrengthMeterProps) {
  const level = passwordStrength(password);
  const { filled, color } = LEVELS[level];
  const empty = password.length === 0;
  return (
    <div id={id} className="flex flex-col gap-1" data-strength={empty ? "none" : level}>
      <div aria-hidden="true" className="flex gap-1">
        {[1, 2, 3].map((n) => (
          <span key={n} className={cn("h-1.5 flex-1 rounded", !empty && n <= filled ? color : "bg-line-strong")} />
        ))}
      </div>
      <p aria-live="polite" className="text-sm text-fg-muted">
        {empty ? "" : `${authCopy.strength.label}: ${authCopy.strength[level]}`}
      </p>
    </div>
  );
}
