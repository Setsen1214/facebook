import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { StrengthMeter } from "@/components/ui/StrengthMeter";
import { authCopy, authFields } from "@/lib/i18n/copy/auth";

// AC-M1-05. No DOM library in the project: render to markup and check the contract.
// The click toggle itself is covered by the register E2E (T-M1-18).

const render = (props: Record<string, unknown>) =>
  renderToStaticMarkup(createElement(PasswordInput, { label: "Нууц үг", name: "password", ...props }));

const toggle = (html: string) => html.match(/<button[^>]*>/)?.[0] ?? "";

describe("PasswordInput", () => {
  it("hides the password by default and offers a 'show' toggle", () => {
    const html = render({});
    expect(html).toMatch(/<input[^>]*type="password"/);
    expect(toggle(html)).toContain(`aria-label="${authFields.showPassword}"`);
    expect(toggle(html)).toContain('aria-pressed="false"');
  });

  it("switches the input type to text when visible, and the toggle says 'hide'", () => {
    const html = render({ defaultVisible: true });
    expect(html).toMatch(/<input[^>]*type="text"/);
    expect(toggle(html)).toContain(`aria-label="${authFields.hidePassword}"`);
    expect(toggle(html)).toContain('aria-pressed="true"');
  });

  it("is keyboard operable: the toggle is a real button of type=button that controls the input", () => {
    const html = render({ id: "pw" });
    expect(toggle(html)).toContain('type="button"');
    expect(toggle(html)).toContain('aria-controls="pw"');
    expect(toggle(html)).not.toContain("tabindex=\"-1\"");
  });

  it("binds the label and links the error for screen readers", () => {
    const html = render({ id: "pw", error: "Буруу" });
    expect(html).toContain('<label for="pw"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toMatch(/aria-describedby="[^"]*pw-error/);
  });

  it("shows the strength meter only when asked", () => {
    expect(render({ id: "pw" })).not.toContain("data-strength");
    expect(render({ id: "pw", showStrength: true, defaultValue: "abc12345" })).toContain('data-strength="weak"');
  });
});

describe("StrengthMeter", () => {
  const meter = (password: string) => renderToStaticMarkup(createElement(StrengthMeter, { password }));

  it("labels weak, ok and strong in Mongolian text, not colour only", () => {
    expect(meter("abc12345")).toContain(authCopy.strength.weak);
    expect(meter("abcdef12345")).toContain(authCopy.strength.ok);
    expect(meter("Abcdefgh1234")).toContain(authCopy.strength.strong);
  });

  it("says nothing for an empty field", () => {
    expect(meter("")).toContain('data-strength="none"');
  });
});
