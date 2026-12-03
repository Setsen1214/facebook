import { describe, expect, it } from "vitest";
import { sql } from "./harness/admin";

// AC-M0-03: every table in `public` has RLS enabled and forced.
describe("public schema RLS (AC-M0-03)", () => {
  it("has no public table without RLS enabled and forced", async () => {
    const rows = await sql<{ table_name: string }>(`
      select c.relname as table_name
      from pg_catalog.pg_class c
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public'
        and c.relkind in ('r', 'p')
        and not (c.relrowsecurity and c.relforcerowsecurity)
      order by 1
    `);
    expect(rows).toEqual([]);
  });

  it("checks at least the M0 tables", async () => {
    const rows = await sql<{ table_name: string }>(`
      select c.relname as table_name
      from pg_catalog.pg_class c
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind in ('r', 'p')
    `);
    const names = rows.map((r) => r.table_name);
    expect(names).toEqual(expect.arrayContaining(["rate_limits", "feature_flags"]));
  });
});
