import { beforeEach, describe, expect, it, vi } from "vitest";
import { createAdmin, type SeedClient } from "../../../supabase/seed/create-admin";

// AC-M1-17: env required, idempotent, confirmed admin, password never printed.
const PASSWORD = "Very-secret-admin-pass-9";
const env = { ADMIN_EMAIL: "Boss@Example.mn", ADMIN_PASSWORD: PASSWORD, NEXT_PUBLIC_SUPABASE_URL: "http://x", SUPABASE_SERVICE_ROLE_KEY: "k" };
let users: { id: string; email: string }[];
const calls = { create: vi.fn(), update: vi.fn(), role: vi.fn(), audit: vi.fn() };

const fake: SeedClient = {
  auth: { admin: {
    listUsers: async () => ({ data: { users }, error: null }),
    createUser: async (o) => {
      calls.create(o);
      users.push({ id: "new-id", email: String(o.email) });
      return { data: { user: { id: "new-id" } }, error: null };
    },
    updateUserById: async (id, o) => (calls.update(id, o), { error: null }),
  } },
  from: () => ({ update: (v) => ({ eq: async (c, id) => (calls.role(v.role, c, id), { error: null }) }) }),
  rpc: async (fn, args) => (calls.audit(fn, args), { error: null }),
};

describe("create-admin seed", () => {
  beforeEach(() => {
    users = [];
    Object.values(calls).forEach((c) => c.mockClear());
  });

  it("exits 1 and touches nothing when env is missing", async () => {
    const lines: string[] = [];
    expect(await createAdmin({ ...env, ADMIN_PASSWORD: "" }, fake, (l) => lines.push(l))).toBe(1);
    expect(lines.join("\n")).toContain("ADMIN_PASSWORD");
    expect(calls.create).not.toHaveBeenCalled();
  });

  it("creates a confirmed admin, audits it and never prints the password", async () => {
    const lines: string[] = [];
    expect(await createAdmin(env, fake, (l) => lines.push(l))).toBe(0);
    expect(calls.create).toHaveBeenCalledWith(expect.objectContaining({ email: "boss@example.mn", password: PASSWORD, email_confirm: true }));
    expect(calls.role).toHaveBeenCalledWith("admin", "user_id", "new-id");
    expect(calls.audit).toHaveBeenCalledWith("write_audit", expect.objectContaining({ p_action: "role_change", p_target_id: "new-id" }));
    expect(lines.join("\n")).not.toContain(PASSWORD);
    expect(lines.join("\n")).toMatch(/change this password/);
  });

  it("is idempotent: a second run keeps the user and its password", async () => {
    await createAdmin(env, fake, () => undefined);
    expect(await createAdmin(env, fake, () => undefined)).toBe(0);
    expect(calls.create).toHaveBeenCalledTimes(1);
    expect(calls.update).toHaveBeenCalledWith("new-id", { email_confirm: true });
    expect(calls.role).toHaveBeenCalledTimes(2);
    expect(users).toHaveLength(1);
  });
});
