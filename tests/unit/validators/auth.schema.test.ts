import { describe, expect, it } from "vitest";
import { authErrors as m } from "@/lib/i18n/copy/auth";
import { changeEmailSchema, changePasswordSchema, resetPasswordSchema } from "@/server/validators/auth-password.schema";
import { emailOnlySchema, fieldsFrom, loginSchema, registerSchema } from "@/server/validators/auth.schema";

const valid = {
  email: "  Bat@Example.MN ",
  password: "abc12345",
  confirmPassword: "abc12345",
  displayName: "Бат-Эрдэнэ",
  birthdate: "1995-04-10",
  consents: { terms: "on", privacy: true, crossBorder: "true" },
};

function fieldsOf(input: unknown) {
  const r = registerSchema.safeParse(input);
  return r.success ? {} : fieldsFrom(r.error);
}

describe("registerSchema (AC-M1-02)", () => {
  it("accepts valid input and normalizes email", () => {
    const r = registerSchema.parse(valid);
    expect(r.email).toBe("bat@example.mn");
    expect(r.consents).toEqual({ terms: true, privacy: true, crossBorder: true });
  });

  it("accepts a pseudonym display name (AC-X-07)", () => {
    expect(registerSchema.safeParse({ ...valid, displayName: "Хар Чоно 99" }).success).toBe(true);
  });

  it.each([
    ["short password", { password: "abc1234", confirmPassword: "abc1234" }, "password", m.passwordShort],
    ["no letter", { password: "12345678", confirmPassword: "12345678" }, "password", m.passwordLetter],
    ["no number", { password: "abcdefgh", confirmPassword: "abcdefgh" }, "password", m.passwordDigit],
    ["mismatch", { confirmPassword: "abc12346" }, "confirmPassword", m.passwordMismatch],
    ["name too short", { displayName: " x " }, "displayName", m.displayNameLength],
    ["name too long", { displayName: "x".repeat(41) }, "displayName", m.displayNameLength],
    ["bad email", { email: "nope" }, "email", m.emailInvalid],
    ["bad birthdate", { birthdate: "2001-02-30" }, "birthdate", m.birthdateInvalid],
    ["future birthdate", { birthdate: "2999-01-01" }, "birthdate", m.birthdateInvalid],
  ])("rejects %s", (_name, patch, field, message) => {
    expect(fieldsOf({ ...valid, ...patch })[field]).toBe(message);
  });

  it.each(["terms", "privacy", "crossBorder"])("rejects missing consent %s", (key) => {
    const consents = { ...valid.consents, [key]: undefined };
    expect(fieldsOf({ ...valid, consents })[`consents.${key}`]).toBe(m.consentRequired);
  });

  it("rejects an unchecked cross-border box (AC-M1-22)", () => {
    const consents = { ...valid.consents, crossBorder: "" };
    expect(fieldsOf({ ...valid, consents })["consents.crossBorder"]).toBe(m.consentRequired);
  });
});

describe("other auth schemas", () => {
  it("login defaults remember to false and does not apply new-password rules", () => {
    expect(loginSchema.parse({ email: "a@b.mn", password: "x" })).toEqual({ email: "a@b.mn", password: "x", remember: false });
    expect(loginSchema.parse({ email: "a@b.mn", password: "x", remember: "on" }).remember).toBe(true);
    expect(loginSchema.safeParse({ email: "a@b.mn", password: "" }).success).toBe(false);
  });

  it("email-only schema validates email", () => {
    expect(emailOnlySchema.safeParse({ email: "x" }).success).toBe(false);
  });

  it("reset password applies the rules and the confirm check", () => {
    expect(resetPasswordSchema.safeParse({ password: "abc12345", confirmPassword: "abc12345" }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ password: "short1", confirmPassword: "short1" }).success).toBe(false);
  });

  it("accepts a Cyrillic-only password with a digit (review N1)", () => {
    expect(resetPasswordSchema.safeParse({ password: "нууцүгээ123", confirmPassword: "нууцүгээ123" }).success).toBe(true);
    const ok = changePasswordSchema.safeParse({ current: "old", next: "нууцүгээ123", confirm: "нууцүгээ123" });
    expect(ok.success).toBe(true);
  });

  it("change password needs a different new password", () => {
    const same = changePasswordSchema.safeParse({ current: "abc12345", next: "abc12345", confirm: "abc12345" });
    expect(same.success ? {} : fieldsFrom(same.error).next).toBe(m.passwordSame);
    expect(changePasswordSchema.safeParse({ current: "old", next: "abc12345", confirm: "abc12345" }).success).toBe(true);
  });

  it("change email needs an email and the password", () => {
    expect(changeEmailSchema.safeParse({ newEmail: "n@b.mn", password: "p" }).success).toBe(true);
    expect(changeEmailSchema.safeParse({ newEmail: "n@b.mn", password: "" }).success).toBe(false);
  });
});
