import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const UID = "11111111-1111-4111-8111-111111111111";
const rpc = vi.fn();
const db = {
  rpc,
  auth: { getClaims: async () => ({ data: { claims: { sub: UID } } }) },
  storage: { from: () => ({ getPublicUrl: (p: string) => ({ data: { publicUrl: `https://cdn/${p}` } }) }) },
};
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => db }));
const { getMe } = await import("@/server/services/me.service");

// Orchestrator fix: the Main layout user comes from one RPC (me_summary) per request.
describe("me.service", () => {
  it("maps me_summary in one call, with space for the teen frame", async () => {
    rpc.mockResolvedValue({ data: { id: UID, handle: "teen1", display_name: "Teen", avatar_path: null, space: "teen", verified: false, unread: 2 }, error: null });
    expect(await getMe()).toEqual({
      ok: true,
      data: { id: UID, handle: "teen1", displayName: "Teen", avatarUrl: null, verified: false, space: "teen", canCreate: false, unreadNotifications: 2 },
    });
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("me_summary");
  });
});
