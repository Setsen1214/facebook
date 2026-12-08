import { describe, expect, it } from "vitest";
import { authErrors } from "@/lib/i18n/copy/auth";
import { meetsPasswordRules } from "@/lib/password-strength";
import { weakPasswordMessage } from "@/lib/weak-password";

// Review fix N1: Cyrillic-only passwords and GoTrue weak_password mapping.
describe("weakPasswordMessage", () => {
  it("passes a Cyrillic-only password with a digit through the app rule", () => {
    expect(meetsPasswordRules("нууцүгээ123")).toBe(true);
    expect(meetsPasswordRules("нууцүгээ")).toBe(false);
  });

  it("maps the length reason to the length message", () => {
    expect(weakPasswordMessage({ code: "weak_password", reasons: ["length"] })).toBe(authErrors.passwordShort);
    expect(weakPasswordMessage({ code: "weak_password", reasons: ["length", "characters"] })).toBe(authErrors.passwordShort);
  });

  it("maps the characters reason to the letter and digit message", () => {
    expect(weakPasswordMessage({ code: "weak_password", reasons: ["characters"] })).toBe(authErrors.passwordLetterDigit);
  });

  it("falls back to the length message without reasons", () => {
    expect(weakPasswordMessage({ code: "weak_password" })).toBe(authErrors.passwordShort);
  });

  it("maps the pwned reason to its own message (N7)", () => {
    expect(weakPasswordMessage({ code: "weak_password", reasons: ["pwned"] })).toBe(authErrors.passwordPwned);
  });

  it("maps GoTrue's 72-byte validation error to the long message (N7)", () => {
    const error = { code: "validation_failed", message: "Password cannot be longer than 72 characters" };
    expect(weakPasswordMessage(error)).toBe(authErrors.passwordLong);
  });

  it("counts UTF-8 bytes, so a 40-letter Cyrillic password is too long (N7)", () => {
    expect(meetsPasswordRules("ж".repeat(40) + "1")).toBe(false);
    expect(meetsPasswordRules("ж".repeat(35) + "1")).toBe(true);
    expect(meetsPasswordRules("a".repeat(71) + "1")).toBe(true);
  });

  it("returns null for other errors", () => {
    expect(weakPasswordMessage({ code: "same_password" })).toBeNull();
    expect(weakPasswordMessage({})).toBeNull();
  });
});
