import { describe, expect, it } from "vitest";
import { isAllowedOrigin } from "@/lib/origin";

// T-M6-12 (AC-M6-09): mutating route handlers accept only Origin == SITE_URL.
describe("isAllowedOrigin", () => {
  const site = "https://bodit.example/";
  it("accepts the site origin, with or without a path or trailing slash", () => {
    expect(isAllowedOrigin("https://bodit.example", site)).toBe(true);
    expect(isAllowedOrigin("https://bodit.example/", site)).toBe(true);
  });
  it("refuses other origins, schemes, ports, subdomains, missing and malformed values", () => {
    for (const o of ["https://evil.example", "http://bodit.example", "https://bodit.example:444", "https://a.bodit.example",
      "https://bodit.example.evil.example", null, undefined, "", "null", "not a url"]) {
      expect(isAllowedOrigin(o, site), String(o)).toBe(false);
    }
  });
});
