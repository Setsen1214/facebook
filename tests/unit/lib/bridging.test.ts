import { describe, expect, it } from "vitest";
import { clusterRaters, cosine, MIN_RATINGS, type Rating } from "@/lib/bridging";

// AC-M4-08: deterministic clustering; raters under 5 ratings unclustered; two camps split.
const notes = Array.from({ length: 10 }, (_, i) => `n${String(i).padStart(2, "0")}`);
const camp = (prefix: string, n: number, likesFirstHalf: boolean): Rating[] =>
  Array.from({ length: n }, (_, r) => `${prefix}${r}`).flatMap((raterId) =>
    notes.map((noteId, i) => ({ raterId, noteId, helpful: (i < 5) === likesFirstHalf })));

const fixture = [...camp("a", 6, true), ...camp("b", 5, false)];

function shuffle<T>(list: T[], seed: number): T[] {
  const out = [...list];
  let s = seed;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

describe("bridging clusters", () => {
  it("splits a two-camp fixture into two clusters", () => {
    const result = clusterRaters(fixture);
    expect(result).toHaveLength(11);
    const of = (id: string) => result.find((r) => r.raterId === id)!.cluster;
    const a = new Set(result.filter((r) => r.raterId.startsWith("a")).map((r) => r.cluster));
    const b = new Set(result.filter((r) => r.raterId.startsWith("b")).map((r) => r.cluster));
    expect(a.size).toBe(1);
    expect(b.size).toBe(1);
    expect(of("a0")).not.toBe(of("b0"));
    expect(result.every((r) => r.ratingsCount === 10)).toBe(true);
  });

  it("is deterministic: the same ratings in any order give the same clusters", () => {
    const first = clusterRaters(fixture);
    for (const seed of [1, 7, 42]) expect(clusterRaters(shuffle(fixture, seed))).toEqual(first);
    expect(clusterRaters(fixture)).toEqual(first);
  });

  it("leaves raters with fewer than 5 ratings unclustered", () => {
    const few = notes.slice(0, MIN_RATINGS - 1).map((noteId) => ({ raterId: "z-few", noteId, helpful: true }));
    const result = clusterRaters([...fixture, ...few]);
    expect(result.map((r) => r.raterId)).not.toContain("z-few");
    expect(clusterRaters(few)).toEqual([]);
  });

  it("needs at least two clustered raters", () => {
    expect(clusterRaters(camp("solo", 1, true))).toEqual([]);
    expect(clusterRaters([])).toEqual([]);
  });

  it("a later rating of the same note replaces the earlier one", () => {
    const twice = [...fixture, { raterId: "a0", noteId: "n00", helpful: false }];
    expect(clusterRaters(twice).find((r) => r.raterId === "a0")!.ratingsCount).toBe(10);
  });

  it("cosine similarity handles zero vectors", () => {
    expect(cosine([0, 0], [1, 1])).toBe(0);
    expect(cosine([1, -1], [-1, 1])).toBeCloseTo(-1);
  });
});
