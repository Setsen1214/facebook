import { describe, expect, it } from "vitest";
import { characterClasses, meetsPasswordRules, passwordStrength } from "@/lib/password-strength";

describe("password rules (AC-M1-02)", () => {
  it("needs 8+ characters, a letter and a number", () => {
    expect(meetsPasswordRules("abc1234")).toBe(false);
    expect(meetsPasswordRules("abcdefgh")).toBe(false);
    expect(meetsPasswordRules("12345678")).toBe(false);
    expect(meetsPasswordRules("abc12345")).toBe(true);
    expect(meetsPasswordRules("нууц1234")).toBe(true);
    expect(meetsPasswordRules(`a1${"x".repeat(71)}`)).toBe(false);
  });
});

describe("password strength (AC-M1-05)", () => {
  it("counts character classes", () => {
    expect(characterClasses("abc")).toBe(1);
    expect(characterClasses("aB1!")).toBe(4);
    expect(characterClasses("Нууц1")).toBe(3);
  });

  it("weak for short or simple passwords", () => {
    expect(passwordStrength("")).toBe("weak");
    expect(passwordStrength("abc12345")).toBe("weak");
    expect(passwordStrength("password")).toBe("weak");
  });

  it("ok for longer two-class or short three-class passwords", () => {
    expect(passwordStrength("abcde12345")).toBe("ok");
    expect(passwordStrength("Abc12345")).toBe("ok");
  });

  it("strong for 12+ characters with 3 classes", () => {
    expect(passwordStrength("Abcdefgh1234")).toBe("strong");
    expect(passwordStrength("monGol-tal-2026")).toBe("strong");
  });
});
