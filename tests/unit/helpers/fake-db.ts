// Chainable fake of the Supabase client for service unit tests. Each `from(table)` or
// `rpc(name)` call records its chained operations; awaiting it returns the next queued
// result for that key ("posts", "rpc:feed_page", "storage:upload"). The last queued
// result repeats. Unqueued keys return { data: null, error: null }.

export type FakeResult = { data?: unknown; error?: { code?: string; message?: string } | null; count?: number | null };
export type FakeCall = { key: string; ops: [string, unknown[]][] };

export function fakeDb(uid: string | null = "11111111-1111-4111-8111-111111111111") {
  const queues = new Map<string, FakeResult[]>();
  const calls: FakeCall[] = [];
  let claimsUid = uid;

  const next = (key: string): FakeResult => {
    const q = queues.get(key);
    if (!q || q.length === 0) return {};
    return (q.length > 1 ? q.shift() : q[0]) ?? {};
  };
  const settle = (key: string) => {
    const r = next(key);
    return { data: r.data ?? null, error: r.error ?? null, count: r.count ?? null };
  };

  function builder(key: string, first?: [string, unknown[]]) {
    const call: FakeCall = { key, ops: first ? [first] : [] };
    calls.push(call);
    const b: unknown = new Proxy(
      {},
      {
        get(_t, prop: string) {
          if (prop === "then") {
            const out = settle(key);
            return (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) => Promise.resolve(out).then(res, rej);
          }
          return (...args: unknown[]) => {
            call.ops.push([prop, args]);
            return b;
          };
        },
      },
    );
    return b;
  }

  const storageOp = (bucket: string, op: string) => async (...args: unknown[]) => {
    calls.push({ key: `storage:${op}`, ops: [["bucket", [bucket]], ["args", args]] });
    return settle(`storage:${op}`);
  };

  const db = {
    from: (table: string) => builder(table),
    rpc: (name: string, args?: unknown) => builder(`rpc:${name}`, ["args", [args]]),
    auth: { getClaims: async () => ({ data: claimsUid ? { claims: { sub: claimsUid } } : null }) },
    storage: {
      from: (bucket: string) => ({
        upload: storageOp(bucket, "upload"),
        createSignedUrls: storageOp(bucket, "createSignedUrls"),
        getPublicUrl: (path: string) => ({ data: { publicUrl: `https://cdn.test/${bucket}/${path}` } }),
      }),
    },
  };

  return {
    db,
    calls,
    on(key: string, ...results: FakeResult[]) {
      queues.set(key, [...results]);
      return this;
    },
    signOut() {
      claimsUid = null;
    },
    /** Every call made against one key. */
    callsTo: (key: string) => calls.filter((c) => c.key === key),
    /** Arguments of the first `op` in the calls to `key`. */
    argsOf: (key: string, op: string) => calls.filter((c) => c.key === key).flatMap((c) => c.ops.filter(([o]) => o === op).map(([, a]) => a)),
    reset() {
      queues.clear();
      calls.length = 0;
      claimsUid = uid;
    },
  };
}

export const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);
