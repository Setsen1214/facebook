// Rater clustering for context notes (spec data 10.4, AC-M4-08). Pure and deterministic:
// a rater-by-note matrix (helpful 1, not helpful -1, missing 0), raters with fewer than
// MIN_RATINGS ratings left unclustered, then 2-means seeded with the two raters of lowest
// cosine similarity, run for ITERATIONS rounds. Input order never changes the result:
// raters and notes are sorted by id first, and ties go to the lower index / cluster 0.
// Seeding is O(raters^2 x notes); fine for the beta scale (the job runs daily).

export type Rating = { raterId: string; noteId: string; helpful: boolean };
export type Assignment = { raterId: string; cluster: 0 | 1; ratingsCount: number };

export const MIN_RATINGS = 5;
export const ITERATIONS = 20;

type Vector = number[];

const dot = (a: Vector, b: Vector) => a.reduce((s, v, i) => s + v * (b[i] ?? 0), 0);
const norm = (a: Vector) => Math.sqrt(dot(a, a));
const dist2 = (a: Vector, b: Vector) => a.reduce((s, v, i) => s + (v - (b[i] ?? 0)) ** 2, 0);

export function cosine(a: Vector, b: Vector): number {
  const n = norm(a) * norm(b);
  return n === 0 ? 0 : dot(a, b) / n;
}

/** Rater ids (sorted) with their vectors over the notes they rated (sorted). */
function matrix(ratings: Rating[]): { raters: string[]; vectors: Vector[]; counts: number[] } {
  const byRater = new Map<string, Map<string, number>>();
  for (const r of ratings) {
    const row = byRater.get(r.raterId) ?? new Map<string, number>();
    row.set(r.noteId, r.helpful ? 1 : -1);
    byRater.set(r.raterId, row);
  }
  const raters = [...byRater.keys()].filter((id) => byRater.get(id)!.size >= MIN_RATINGS).sort();
  const notes = [...new Set(raters.flatMap((id) => [...byRater.get(id)!.keys()]))].sort();
  const vectors = raters.map((id) => notes.map((n) => byRater.get(id)!.get(n) ?? 0));
  return { raters, vectors, counts: raters.map((id) => byRater.get(id)!.size) };
}

/** Indexes of the pair with the lowest cosine similarity (first pair wins ties). */
function seeds(vectors: Vector[]): [number, number] {
  let best: [number, number] = [0, 1];
  let low = Infinity;
  for (let i = 0; i < vectors.length; i++) {
    for (let j = i + 1; j < vectors.length; j++) {
      const c = cosine(vectors[i]!, vectors[j]!);
      if (c < low) [low, best] = [c, [i, j]];
    }
  }
  return best;
}

function mean(vectors: Vector[], fallback: Vector): Vector {
  if (vectors.length === 0) return fallback;
  return fallback.map((_, k) => vectors.reduce((s, v) => s + (v[k] ?? 0), 0) / vectors.length);
}

/** Clusters raters with MIN_RATINGS or more ratings into 0 and 1; others are left out. */
export function clusterRaters(ratings: Rating[]): Assignment[] {
  const { raters, vectors, counts } = matrix(ratings);
  if (raters.length < 2) return [];
  const [s0, s1] = seeds(vectors);
  let centroids: [Vector, Vector] = [vectors[s0]!, vectors[s1]!];
  let labels: (0 | 1)[] = [];
  for (let round = 0; round < ITERATIONS; round++) {
    labels = vectors.map((v) => (dist2(v, centroids[1]) < dist2(v, centroids[0]) ? 1 : 0));
    centroids = [
      mean(vectors.filter((_, i) => labels[i] === 0), centroids[0]),
      mean(vectors.filter((_, i) => labels[i] === 1), centroids[1]),
    ];
  }
  return raters.map((raterId, i) => ({ raterId, cluster: labels[i]!, ratingsCount: counts[i]! }));
}
