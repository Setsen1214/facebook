import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { updateTeenProfileSchema } from "@/server/validators/teen.schema";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/teen-profile.service");

const UID = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const row = (id: string) => ({ user_id: id, display_name: "Туяа", avatar_path: null, hobbies: ["зураг"], handle_code: "ABCD2345", approved_at: "2026-12-01" });

// T-M5-17 (AC-M5-08): only display name, avatar and hobbies; no bio, city or birthdate.
describe("teen-profile.service", () => {
  beforeEach(() => f.reset());

  it("validates name and at most 10 hobbies", () => {
    expect(updateTeenProfileSchema.safeParse({ displayName: "", hobbies: [] }).success).toBe(false);
    expect(updateTeenProfileSchema.safeParse({ displayName: "Т", hobbies: Array(11).fill("x") }).success).toBe(false);
    expect(updateTeenProfileSchema.parse({ displayName: " Туяа ", hobbies: "зураг, хөгжим" })).toEqual({ displayName: "Туяа", hobbies: ["зураг", "хөгжим"] });
  });

  it("selects only the allowed columns", async () => {
    f.on("teen_profiles", { data: row(UID) });
    expect(await svc.myTeenProfile()).toMatchObject({ ok: true, data: { userId: UID, handleCode: "ABCD2345", approved: true } });
    const [columns] = f.argsOf("teen_profiles", "select")[0] as [string];
    expect(columns).not.toMatch(/bio|city|birth|school|phone|email|location/);
  });

  it("hides another teen's handle code; NOT_FOUND when RLS hides the row", async () => {
    f.on("teen_profiles", { data: row(OTHER) });
    expect(await svc.teenProfile(OTHER)).toMatchObject({ ok: true, data: { userId: OTHER, handleCode: null } });
    f.on("teen_profiles", { data: null });
    expect(code(await svc.teenProfile(OTHER))).toBe("NOT_FOUND");
  });

  it("updates own row only; avatar must be in the caller's folder", async () => {
    f.on("teen_profiles", { data: row(UID) });
    await svc.updateTeenProfile({ displayName: "Туяа", hobbies: ["зураг"] });
    expect(f.argsOf("teen_profiles", "update")[0]).toEqual([{ display_name: "Туяа", hobbies: ["зураг"] }]);
    expect(f.argsOf("teen_profiles", "eq")[0]).toEqual(["user_id", UID]);
    expect(code(await svc.updateTeenProfile({ displayName: "Т", hobbies: [], avatarPath: `${OTHER}/${OTHER}.webp` }))).toBe("FORBIDDEN");
  });

  it("never uses the service role", () => {
    expect(readFileSync("src/server/services/teen-profile.service.ts", "utf8")).not.toMatch(/service-client|getServiceClient/);
  });
});
