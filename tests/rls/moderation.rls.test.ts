import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, ids, postAs, socialUsers } from "./harness/social";

// moderate_content and decide_report (AC-M2-21): staff only, reason required, status set,
// moderation_actions + audit rows, owner and reporter notified.
let author: FreshUser, reporter: FreshUser;
let post: string, reportId: string;

beforeAll(async () => {
  [author, reporter] = await socialUsers("mo", "mr");
  post = await postAs(author, "bad post");
  reportId = (await reporter.db.from("reports").insert({ reporter_id: reporter.id, target_type: "post", target_id: post, reason: "hate" }).select("id").single()).data!.id;
});
afterAll(() => dropAll([author, reporter]));

describe("decide_report", () => {
  it("non-staff cannot decide or moderate", async () => {
    expect((await reporter.db.rpc("decide_report", { p_id: reportId, p_decision: "uphold", p_reason: "x" })).error?.code).toBe("42501");
    expect((await author.db.rpc("moderate_content", { p_target_type: "post", p_target_id: post, p_action: "restore", p_reason: "x" })).error?.code).toBe("42501");
  });

  it("a reason is required", async () => {
    const mod = await as("moderator");
    expect((await mod.rpc("decide_report", { p_id: reportId, p_decision: "uphold", p_reason: " " })).error?.code).toBe("22023");
  });

  it("uphold with remove sets status and reason, writes action and audit, notifies both", async () => {
    const mod = await as("moderator");
    const res = await mod.rpc("decide_report", { p_id: reportId, p_decision: "uphold", p_reason: "Үзэн ядалт", p_content_action: "remove" });
    expect(res.error).toBeNull();
    const row = (await author.db.from("posts").select("status, moderation_reason").eq("id", post).single()).data;
    expect(row).toEqual({ status: "removed", moderation_reason: "Үзэн ядалт" });
    expect(ids((await reporter.db.from("posts").select("id").eq("id", post)).data)).toEqual([]);
    const acts = (await admin().from("moderation_actions").select("action, report_id").eq("target_id", post)).data;
    expect(acts).toEqual([{ action: "remove", report_id: reportId }]);
    const audit = await admin().from("admin_audit_log").select("action").eq("target_id", reportId);
    expect((audit.data ?? []).map((a) => a.action)).toContain("decide_report");
    expect((await author.db.from("notifications").select("type").eq("target_id", post)).data).toEqual([{ type: "system" }]);
    expect((await reporter.db.from("notifications").select("type").eq("target_id", reportId)).data).toEqual([{ type: "report_outcome" }]);
    expect((await reporter.db.from("reports").select("status").eq("id", reportId).single()).data?.status).toBe("upheld");
  });

  it("a decided report cannot be decided again", async () => {
    const mod = await as("moderator");
    expect((await mod.rpc("decide_report", { p_id: reportId, p_decision: "dismiss", p_reason: "x" })).error?.code).toBe("P0002");
  });

  it("restore makes the post visible and clears the reason", async () => {
    const mod = await as("admin");
    expect((await mod.rpc("moderate_content", { p_target_type: "post", p_target_id: post, p_action: "restore", p_reason: "Алдаа" })).error).toBeNull();
    expect((await reporter.db.from("posts").select("status, moderation_reason").eq("id", post).single()).data).toEqual({ status: "visible", moderation_reason: null });
  });

  it("moderation_actions are staff-only", async () => {
    expect((await author.db.from("moderation_actions").select("id").eq("target_id", post)).data).toEqual([]);
    expect(((await (await as("moderator")).from("moderation_actions").select("id").eq("target_id", post)).data ?? []).length).toBe(2);
  });
});
