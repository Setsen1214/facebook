import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// XSS guard (spec 6.3, AC-M6-08 support): user text is rendered by React escaping only. No
// file in src/ or public/ may use raw-HTML sinks or string evaluation.
const SINKS = /dangerouslySetInnerHTML|\.innerHTML\s*=|\.outerHTML\s*=|insertAdjacentHTML|document\.write\(|new Function\(|\beval\(/;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|jsx?|mjs)$/.test(p) ? [p] : [];
  });
}

describe("no raw-HTML sinks", () => {
  it("src/ and public/ never use dangerouslySetInnerHTML, innerHTML, document.write or eval", () => {
    const hits = [...walk("src"), ...walk("public")].filter((f) => SINKS.test(readFileSync(f, "utf8")));
    expect(hits).toEqual([]);
  });

  it("the guard itself catches a sink", () => {
    expect(SINKS.test("<div dangerouslySetInnerHTML={{ __html: bio }} />")).toBe(true);
    expect(SINKS.test("el.innerHTML = name")).toBe(true);
  });
});
