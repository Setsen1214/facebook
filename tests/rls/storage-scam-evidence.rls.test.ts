import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { submitScam } from "./harness/market";
import { dropAll, socialUser, socialUsers } from "./harness/social";
import { TINY_PNG } from "./harness/verification";
import { dropScamData } from "./harness/scam-cleanup";
import { CONSENT_VERSIONS } from "@/config/consent-versions";

// scam-evidence bucket (spec data 9, AC-M3-16): private; reporter and staff read; anon never.
let reporter: FreshUser, other: FreshUser, unverified: FreshUser;
let report: string, file: string;
const put = (u: FreshUser, name: string) =>
  u.db.storage.from("scam-evidence").upload(name, TINY_PNG, { contentType: "image/png" });

beforeAll(async () => {
  [reporter, other] = await socialUsers("er", "eo");
  unverified = await socialUser("eu", { verified: false });
  report = (await submitScam(reporter)).data!;
  file = (await reporter.db.from("scam_evidence").select("path").eq("report_id", report).single()).data!.path;
});
afterAll(async () => {
  await dropScamData([reporter, other, unverified]);
  await dropAll([reporter, other, unverified]);
});

describe("scam-evidence storage", () => {
  it("the bucket is private: no public URL access", async () => {
    const url = reporter.db.storage.from("scam-evidence").getPublicUrl(file).data.publicUrl;
    expect((await fetch(url)).ok).toBe(false);
  });

  it("the reporter and staff download; another user and anon cannot", async () => {
    expect((await reporter.db.storage.from("scam-evidence").download(file)).error).toBeNull();
    expect((await (await as("moderator")).storage.from("scam-evidence").download(file)).error).toBeNull();
    expect((await other.db.storage.from("scam-evidence").download(file)).error).not.toBeNull();
    expect((await (await as("anon")).storage.from("scam-evidence").download(file)).error).not.toBeNull();
  });

  it("nobody else uploads into a filed report's folder; unverified users cannot upload", async () => {
    expect((await put(other, `${report}/${crypto.randomUUID()}.png`)).error).not.toBeNull();
    expect((await put(unverified, `${crypto.randomUUID()}/${crypto.randomUUID()}.png`)).error).not.toBeNull();
    expect((await put(reporter, `bad/${crypto.randomUUID()}.png`)).error).not.toBeNull();
  });

  it("evidence of another user's upload cannot be claimed in a report", async () => {
    const id = crypto.randomUUID();
    const name = `${id}/${crypto.randomUUID()}.png`;
    expect((await put(other, name)).error).toBeNull();
    const r = await reporter.db.rpc("submit_scam_report", {
      p_id: id, p_subject_kind: "username", p_handle: "nobody-here", p_phone_hmac: null as never, p_scam_type: "other",
      p_description: "Өөр хүний файлыг ашиглах оролдлого.", p_paths: [name], p_consent_version: CONSENT_VERSIONS.scam_report,
    });
    expect(r.error?.message).toMatch(/evidence required/);
  });

  it("clients cannot delete evidence", async () => {
    const del = await reporter.db.storage.from("scam-evidence").remove([file]);
    expect(del.data ?? []).toEqual([]);
  });
});
