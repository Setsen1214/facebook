import jsQR from "jsqr";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { qrPng } from "@/lib/qr-png";
import { decodePngRgba } from "../helpers/png-decode";

vi.mock("server-only", () => ({}));
vi.mock("@/config/env", () => ({ getEnv: () => ({ SITE_URL: "https://bodit.example/" }) }));
const requireStaff = vi.fn();
vi.mock("@/server/services/admin-guard.service", () => ({ requireStaff: (...a: unknown[]) => requireStaff(...a) }));
const selectSourceSlug = vi.fn();
vi.mock("@/server/db/queries/growth", () => ({ selectSourceSlug: (...a: unknown[]) => selectSourceSlug(...a) }));
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => ({}) }));
const { GET } = await import("@/app/api/admin/sources/[id]/qr/route");

/** Decodes a PNG and reads the QR code in it. */
function decodePng(png: Buffer): string | null {
  const { width, height, rgba } = decodePngRgba(png);
  return jsQR(rgba, width, height)?.data ?? null;
}

const ID = "0f8b6c1e-2a3b-4c5d-8e9f-a0b1c2d3e4f5";
const call = (id = ID) => GET(new NextRequest(`https://bodit.example/api/admin/sources/${id}/qr`), { params: Promise.resolve({ id }) });

// AC-M1-27: the PNG decodes to `${SITE_URL}/?ref=<slug>`; non-admins get 403.
describe("source QR", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireStaff.mockResolvedValue({ ok: true, data: { userId: "a1", role: "admin" } });
    selectSourceSlug.mockResolvedValue("ix-surguuli");
  });

  it("encodes URLs of many lengths so that a decoder reads them back", async () => {
    for (const len of [1, 14, 40, 85, 123, 213]) {
      const text = ("https://x.mn/?ref=" + "a".repeat(len)).slice(0, Math.max(len, 1));
      expect(decodePng(await qrPng(text, 400))).toBe(text);
    }
  });

  it("returns a 512 px PNG attachment of the source URL", async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("content-disposition")).toContain("qr-ix-surguuli.png");
    const png = Buffer.from(await res.arrayBuffer());
    expect(png.readUInt32BE(16)).toBe(512);
    expect(decodePng(png)).toBe("https://bodit.example/?ref=ix-surguuli");
    expect(requireStaff).toHaveBeenCalledWith("admin");
  });

  it("refuses non-admins and unknown ids", async () => {
    requireStaff.mockResolvedValue({ ok: false, error: { code: "FORBIDDEN", message: "x" } });
    expect((await call()).status).toBe(403);
    requireStaff.mockResolvedValue({ ok: true, data: { userId: "a1", role: "admin" } });
    selectSourceSlug.mockResolvedValue(null);
    expect((await call()).status).toBe(404);
    expect((await call("not-a-uuid")).status).toBe(404);
  });
});
