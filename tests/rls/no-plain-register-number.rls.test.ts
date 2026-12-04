import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { leaksInLogs } from "../e2e/helpers/log-capture";
import { admin, sql } from "./harness/admin";
import { as } from "./harness/as";
import { dropUser, freshUser, type FreshUser } from "./harness/fresh";
import { clearVerification, submitRequest } from "./harness/verification";

// AC-M1-34 / AC-X-04 (start): approving with a register number stores only its peppered
// HMAC. The plain number appears in no table, view column or captured log.
vi.mock("server-only", () => ({}));
process.loadEnvFile(".env.local");
const { registerHmac } = await import("@/server/services/admin-verification-decide.service");

const PLAIN = `ӨҮ${String(50 + Math.floor(Math.random() * 49))}0715${String(Math.floor(Math.random() * 90) + 10)}`;
let user: FreshUser;

beforeAll(async () => {
  user = await freshUser("plain-reg");
  const { rid } = await submitRequest(user.db, user.id);
  const res = await (await as("moderator")).rpc("decide_verification", {
    p_request: rid, p_decision: "approve", p_hmac: registerHmac(PLAIN),
  });
  expect(res.data).toMatchObject({ result: "approved" });
});
afterAll(async () => {
  if (user) { await clearVerification(user.id); await dropUser(user.id); }
});

/** Text columns of every table in public, auth and storage that contain `needle`. */
async function columnsContaining(needle: string): Promise<string[]> {
  const cols = await sql<{ s: string; t: string; c: string }>(`
    select c.table_schema as s, c.table_name as t, c.column_name as c
    from information_schema.columns c
    join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name
    where c.table_schema in ('public', 'auth', 'storage') and t.table_type = 'BASE TABLE'
      and c.data_type in ('text', 'character varying', 'jsonb', 'json', 'USER-DEFINED', 'ARRAY')`);
  const hits: string[] = [];
  const lit = needle.replace(/'/g, "''");
  for (const { s, t, c } of cols) {
    const rows = await sql<{ n: number }>(
      `select count(*)::int as n from "${s}"."${t}" where "${c}"::text ilike '%${lit}%'`,
    );
    if (rows[0]!.n > 0) hits.push(`${s}.${t}.${c}`);
  }
  return hits;
}

describe("no plain register number", () => {
  it("the stored HMAC is the peppered one, not a bare hash of the number", async () => {
    const { data } = await admin().from("id_hashes").select("hmac").eq("user_id", user.id).single();
    expect(data?.hmac).toBe(registerHmac(PLAIN));
  });

  it("no table column holds the number or its digits", async () => {
    expect(await columnsContaining(PLAIN)).toEqual([]);
    expect(await columnsContaining(PLAIN.slice(2))).toEqual([]);
  });

  it("no captured log holds it", () => {
    expect(leaksInLogs(PLAIN, "30m")).toEqual([]);
  });
});
