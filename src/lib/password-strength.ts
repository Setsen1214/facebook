// Password rules and strength meter (AC-M1-02, AC-M1-05). Pure, shared by client and server.

export type PasswordStrength = "weak" | "ok" | "strong";

export const PASSWORD_MIN = 8;
/** bcrypt ignores bytes after 72 (UTF-8), so longer passwords are refused. A Cyrillic letter is 2 bytes. */
export const PASSWORD_MAX = 72;

/** UTF-8 byte length, the unit GoTrue/bcrypt limits (launch fix N7). */
export function passwordBytes(password: string): number {
  return new TextEncoder().encode(password).length;
}

const CLASSES = [/[a-zа-яөүё]/, /[A-ZА-ЯӨҮЁ]/, /\d/, /[^A-Za-zА-Яа-яӨөҮүЁё\d]/];

/** Number of character classes used: lower, upper, digit, symbol (Latin and Cyrillic letters). */
export function characterClasses(password: string): number {
  return CLASSES.filter((re) => re.test(password)).length;
}

export function hasLetter(password: string): boolean {
  return /[A-Za-zА-Яа-яӨөҮүЁё]/.test(password);
}

export function hasDigit(password: string): boolean {
  return /\d/.test(password);
}

/** Minimum rules for every new password: 8+ characters, at most 72 bytes, a letter and a number. */
export function meetsPasswordRules(password: string): boolean {
  return (
    password.length >= PASSWORD_MIN &&
    passwordBytes(password) <= PASSWORD_MAX &&
    hasLetter(password) &&
    hasDigit(password)
  );
}

/**
 * Meter level by length and character classes.
 * strong: 12+ characters and 3+ classes. ok: rules met and (10+ characters or 3+ classes).
 * weak: anything else, for example `abc12345`.
 */
export function passwordStrength(password: string): PasswordStrength {
  if (!meetsPasswordRules(password)) return "weak";
  const classes = characterClasses(password);
  if (password.length >= 12 && classes >= 3) return "strong";
  if (password.length >= 10 || classes >= 3) return "ok";
  return "weak";
}
