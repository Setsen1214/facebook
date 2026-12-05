import { readFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const bearer = "unit-cron-bearer";
vi.mock("@/config/env", () => ({ getEnv: () => ({ CRON_SECRET: bearer }) }));

type Rpc = { name: string; args: unknown; range?: [number, number] };
const rpcs: Rpc[] = [];
let pages: unknown[][] = [];
let replaceError: unknown = null;
function rpc(name: string, args?: unknown) {
  const call: Rpc = { name, args };
  rpcs.push(call);
  const result = () => (name === "note_ratings_recent" ? { data: pages.shift() ?? [], error: null } : { data: 0, error: replaceError });
  return {
    range: (a: number, b: number) => ((call.range = [a, b]), Promise.resolve(result())),
    then: (res: (v: unknown) => void) => res(result()),
  };
}
vi.mock("@/server/db/service-client", () => ({ getServiceClient: () => ({ rpc }) }));
const { GET } = await import("@/app/api/cron/note-clusters/route");

const URL = "https://x/api/cron/note-clusters";
const authed = () => new NextRequest(URL, { headers: { authorization: `Bearer ${bearer}` } });
const notes = Array.from({ length: 6 }, (_, i) => `00000000-0000-4000-8000-00000000000${i}`);
const camp = (rater: string, likesFirst: boolean) =>
  notes.map((note_id, i) => ({ rater_id: rater, note_id, helpful: (i < 3) === likesFirst }));

// AC-M4-09: bearer required; the job clusters recent ratings and replaces the rows.
describe("note-clusters cron", () => {
  beforeEach(() => {
    rpcs.length = 0;
    replaceError = null;
  });

  it("rejects calls without the bearer secret", async () => {
    expect((await GET(new NextRequest(URL))).status).toBe(401);
    expect((await GET(new NextRequest(URL, { headers: { authorization: "Bearer nope" } }))).status).toBe(401);
    expect(rpcs).toHaveLength(0);
  });

  it("clusters two camps and replaces note_rater_clusters", async () => {
    pages = [[...camp("r-a1", true), ...camp("r-a2", true), ...camp("r-b1", false), ...camp("r-b2", false), ...camp("r-few", true).slice(0, 4)]];
    const res = await GET(authed());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, data: { ratings: 28, clustered: 4 } });
    const replace = rpcs.find((r) => r.name === "replace_note_clusters")!;
    const rows = (replace.args as { p_rows: { rater_id: string; cluster: number; ratings_count: number }[] }).p_rows;
    const of = (id: string) => rows.find((r) => r.rater_id === id)!.cluster;
    expect(rows.map((r) => r.rater_id)).toEqual(["r-a1", "r-a2", "r-b1", "r-b2"]);
    expect(of("r-a1")).toBe(of("r-a2"));
    expect(of("r-b1")).toBe(of("r-b2"));
    expect(of("r-a1")).not.toBe(of("r-b1"));
  });

  it("reads every page of ratings and fails closed when the write fails", async () => {
    pages = [Array.from({ length: 1000 }, () => camp("r-x", true)[0]), []];
    replaceError = { code: "XX000" };
    expect((await GET(authed())).status).toBe(500);
    expect(rpcs.filter((r) => r.name === "note_ratings_recent").map((r) => r.range)).toEqual([[0, 999], [1000, 1999]]);
  });

  it("is scheduled daily in vercel.json", () => {
    const crons = (JSON.parse(readFileSync("vercel.json", "utf8")) as { crons: { path: string }[] }).crons;
    expect(crons.map((c) => c.path)).toContain("/api/cron/note-clusters");
  });
});
