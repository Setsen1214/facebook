import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { emptyList, listReducer, mergeHead, type ListState } from "@/lib/list-state";

// AC-M2-12, AC-M2-32: the list state behind useInfiniteList (no DOM library in the
// project, so the reducer is tested directly), and a grep that every list UI pages
// through the one hook.

type Row = { id: string; v?: number };
const reduce = listReducer<Row>((r) => r.id);
const rows = (...ids: string[]): Row[] => ids.map((id) => ({ id }));
const page = (items: Row[], nextCursor: string | null) => ({ items, nextCursor });

function after(...actions: Parameters<typeof reduce>[1][]): ListState<Row> {
  return actions.reduce(reduce, emptyList<Row>());
}

describe("list state", () => {
  it("starts idle and empty, not loaded", () => {
    expect(emptyList()).toMatchObject({ items: [], hasMore: true, loaded: false, status: "idle" });
  });

  it("first start is loading; a later reset is refreshing and keeps the items on screen", () => {
    expect(after({ type: "start", reset: true }).status).toBe("loading");
    const s = after({ type: "page", page: page(rows("a"), "c1"), reset: true }, { type: "start", reset: true });
    expect(s.status).toBe("refreshing");
    expect(s.items).toHaveLength(1);
  });

  it("appends pages without duplicates and stops when nextCursor is null (all caught up)", () => {
    const s = after(
      { type: "page", page: page(rows("a", "b"), "c1"), reset: true },
      { type: "page", page: page(rows("b", "c"), null), reset: false },
    );
    expect(s.items.map((r) => r.id)).toEqual(["a", "b", "c"]);
    expect(s).toMatchObject({ hasMore: false, cursor: null, loaded: true, status: "idle" });
  });

  it("a reset page replaces the items (pull-to-refresh reloads page 1)", () => {
    const s = after(
      { type: "page", page: page(rows("a", "b"), "c1"), reset: true },
      { type: "page", page: page(rows("z"), "c2"), reset: true },
    );
    expect(s.items.map((r) => r.id)).toEqual(["z"]);
    expect(s.cursor).toBe("c2");
  });

  it("a failure keeps the items and the cursor so retry continues", () => {
    const s = after({ type: "page", page: page(rows("a"), "c1"), reset: true }, { type: "fail", message: "x" });
    expect(s).toMatchObject({ status: "error", error: "x", cursor: "c1" });
    expect(s.items).toHaveLength(1);
  });

  it("head merges new rows on top and refreshes known rows in place", () => {
    expect(mergeHead<Row>([{ id: "a", v: 1 }, { id: "b" }], [{ id: "n" }, { id: "a", v: 2 }], (r) => r.id))
      .toEqual([{ id: "n" }, { id: "a", v: 2 }, { id: "b" }]);
  });

  it("patch and remove touch one row; clear resets", () => {
    const base = after({ type: "page", page: page(rows("a", "b"), null), reset: true });
    expect(reduce(base, { type: "patch", id: "b", patch: (r) => ({ ...r, v: 9 }) }).items[1]).toEqual({ id: "b", v: 9 });
    expect(reduce(base, { type: "remove", id: "a" }).items.map((r) => r.id)).toEqual(["b"]);
    expect(reduce(base, { type: "clear" })).toEqual(emptyList());
  });
});

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

describe("one list hook (AC-M2-32)", () => {
  it("every file that fetches a list page goes through useInfiniteList", () => {
    const callers = [...walk("src/hooks"), ...walk("src/components")].filter((p) => /\bapiList[<(]/.test(readFileSync(p, "utf8")));
    expect(callers.length).toBeGreaterThan(0);
    for (const p of callers) expect(readFileSync(p, "utf8"), p).toMatch(/useInfiniteList/);
  });
});
