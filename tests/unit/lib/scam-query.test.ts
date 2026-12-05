import { describe, expect, it } from "vitest";
import { handleFromProfileUrl, parseScamQuery } from "@/lib/scam-query";

// Scam check query parsing (AC-M3-12).
describe("parseScamQuery", () => {
  it("reads phones, profile links and handles", () => {
    expect(parseScamQuery("9911 2233")).toEqual({ kind: "phone", phone: "99112233" });
    expect(parseScamQuery("/u/bat")).toEqual({ kind: "handle", handle: "bat" });
    expect(parseScamQuery("https://bodit.mn/u/Bat.E/")).toEqual({ kind: "handle", handle: "bat.e" });
    expect(parseScamQuery("@dorj_1")).toEqual({ kind: "handle", handle: "dorj_1" });
  });

  it("returns null for text that is none of them", () => {
    for (const q of ["", "ab", "Бат-Эрдэнэ", "https://x.mn/p/123", "a b c"]) expect(parseScamQuery(q)).toBeNull();
    expect(handleFromProfileUrl("/u/")).toBeNull();
  });
});
