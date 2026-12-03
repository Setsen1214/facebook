import { afterEach, describe, expect, it } from "vitest";
import { isSensitiveKey, logger, redact, setLogSink } from "@/lib/logger";

afterEach(() => setLogSink(null));

function capture() {
  const lines: string[] = [];
  setLogSink((_level, line) => lines.push(line));
  return lines;
}

describe("logger redaction", () => {
  it.each(["password", "token", "email", "birthdate", "phone", "image", "id"])(
    "redacts the %s field",
    (field) => {
      const lines = capture();
      logger.info("event", { [field]: "PII-VALUE", safe: "ok" });
      expect(lines[0]).not.toContain("PII-VALUE");
      expect(lines[0]).toContain("[REDACTED]");
      expect(lines[0]).toContain('"safe":"ok"');
    },
  );

  it("redacts variants and nested objects and arrays", () => {
    const out = JSON.stringify(
      redact({
        user: { newPassword: "a", access_token: "b", user_id: "c", userId: "d" },
        list: [{ phoneNumber: "e" }, { imagePath: "f" }],
      }),
    );
    for (const v of ['"a"', '"b"', '"c"', '"d"', '"e"', '"f"']) expect(out).not.toContain(v);
  });

  it("keeps harmless keys", () => {
    expect(isSensitiveKey("count")).toBe(false);
    expect(isSensitiveKey("valid")).toBe(false);
    expect(isSensitiveKey("scope")).toBe(false);
  });

  it("logs errors without the stack", () => {
    const lines = capture();
    const err = new Error("boom");
    logger.error("failed", { err });
    expect(lines[0]).toContain("boom");
    expect(lines[0]).not.toContain("at ");
  });

  it("writes JSON with level and message", () => {
    const lines = capture();
    logger.warn("hello");
    expect(JSON.parse(lines[0] ?? "{}")).toMatchObject({ level: "warn", msg: "hello" });
  });
});
