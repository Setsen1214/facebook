import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { submitScam } from "./harness/market";
import { dropAll, socialUsers } from "./harness/social";
import { dropScamData } from "./harness/scam-cleanup";

// scam_responses (AC-M3-13): the accused answers an upheld report; staff accept or reject.
let reporter: FreshUser, accused: FreshUser, other: FreshUser;
let handle: string;
const body = "Би бараагаа илгээсэн, баримт байгаа.";
const upheld = async () => {
  const id = (await submitScam(reporter, { handle })).data!;
  await (await as("moderator")).rpc("decide_scam_report", { p_id: id, p_decision: "uphold", p_reason: "Нотлогдсон" });
  return id;
};
const respond = (u: FreshUser, report: string, kind = "response") =>
  u.db.rpc("respond_scam_report", { p_report: report, p_kind: kind, p_body: body });
const decide = async (id: string, decision: "accept" | "reject") =>
  (await as("moderator")).rpc("decide_scam_response", { p_id: id, p_decision: decision, p_reason: "Шалгасан" });

beforeAll(async () => {
  [reporter, accused, other] = await socialUsers("rr", "ra", "ro");
  handle = (await admin().from("profiles").select("handle").eq("id", accused.id).single()).data!.handle as string;
});
afterAll(async () => {
  await dropScamData([reporter, accused, other]);
  await dropAll([reporter, accused, other]);
});

describe("scam_responses", () => {
  it("only the accused responds, only on an upheld report, one open at a time", async () => {
    const open = (await submitScam(reporter, { handle })).data!;
    expect((await respond(accused, open)).error?.message).toMatch(/not_allowed/);
    const id = await upheld();
    expect((await respond(other, id)).error?.message).toMatch(/not_allowed/);
    expect((await respond(accused, id)).error).toBeNull();
    expect((await respond(accused, id, "appeal")).error?.message).toMatch(/already open/);
    expect((await accused.db.from("scam_responses").insert({ report_id: id, author_id: accused.id, kind: "response", body })).error?.code).toBe("42501");
  });

  it("the pending response shows in scam_public; the author and staff read the row", async () => {
    const id = await upheld();
    const rid = (await respond(accused, id)).data!;
    const pub = (await (await as("anon")).from("scam_public").select("response").eq("id", id).single()).data!;
    expect(pub.response).toBe(body);
    expect((await accused.db.from("scam_responses").select("id").eq("id", rid)).data).toHaveLength(1);
    expect((await other.db.from("scam_responses").select("id").eq("id", rid)).data).toEqual([]);
    expect((await (await as("moderator")).from("scam_responses").select("id").eq("id", rid)).data).toHaveLength(1);
  });

  it("accepting dismisses the report and removes it from the public check", async () => {
    const id = await upheld();
    const rid = (await respond(accused, id, "appeal")).data!;
    expect((await accused.db.rpc("decide_scam_response", { p_id: rid, p_decision: "accept", p_reason: "x" })).error?.code).toBe("42501");
    expect((await decide(rid, "accept")).error).toBeNull();
    expect((await admin().from("scam_reports").select("status").eq("id", id).single()).data!.status).toBe("dismissed");
    expect((await (await as("anon")).from("scam_public").select("id").eq("id", id)).data).toEqual([]);
    const audit = await admin().from("admin_audit_log").select("action").eq("target_id", rid);
    expect(audit.data?.map((a) => a.action)).toContain("decide_scam_response");
  });

  it("rejecting keeps the report upheld and hides the response text", async () => {
    const id = await upheld();
    const rid = (await respond(accused, id)).data!;
    expect((await decide(rid, "reject")).error).toBeNull();
    const pub = (await (await as("anon")).from("scam_public").select("response").eq("id", id).single()).data!;
    expect(pub.response).toBeNull();
    expect((await respond(accused, id, "appeal")).error).toBeNull();
  });
});
