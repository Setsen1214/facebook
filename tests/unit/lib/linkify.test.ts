import { describe, expect, it } from "vitest";
import { LINK_REL, linkify, safeHref } from "@/lib/linkify";

// Linkify (AC-M2-09, AC-M2-28): text stays text, only http(s) links, rel attribute.
describe("linkify", () => {
  it("splits text, tags and links", () => {
    const out = linkify("Үз https://example.mn/a?b=1. #Мэдээ");
    expect(out).toEqual([
      { kind: "text", text: "Үз " },
      { kind: "link", text: "https://example.mn/a?b=1", href: "https://example.mn/a?b=1", rel: LINK_REL },
      { kind: "text", text: ". " },
      { kind: "tag", text: "#Мэдээ", href: "/search?q=%23%D0%BC%D1%8D%D0%B4%D1%8D%D1%8D&type=posts" },
    ]);
    expect(LINK_REL).toBe("nofollow noopener noreferrer ugc");
  });

  it("keeps script and markup as plain text", () => {
    const body = `<script>alert(1)</script><img src=x onerror="alert(1)">`;
    expect(linkify(body)).toEqual([{ kind: "text", text: body }]);
  });

  it("does not link other schemes or credentials", () => {
    for (const s of ["javascript:alert(1)", "data:text/html,x", "ftp://x.mn"]) {
      expect(linkify(s).every((seg) => seg.kind === "text")).toBe(true);
    }
    expect(safeHref("https://user:pw@evil.mn")).toBeNull();
    expect(safeHref("http://")).toBeNull();
  });

  it("leaves over-long tags as text", () => {
    expect(linkify(`#${"a".repeat(31)}`)).toEqual([{ kind: "text", text: `#${"a".repeat(31)}` }]);
  });
});
