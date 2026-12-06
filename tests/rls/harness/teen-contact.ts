// M5 adult-contact cases (AC-M5-10), shared by teen-adult-contact and promote-regression.
import { expect, it } from "vitest";
import type { Db } from "./admin";
import { handleOf } from "./teen";
import type { TeenWorld } from "./teen-world";

export function adultContactCases(get: () => { w: TeenWorld; adults: [string, Db][] }) {
  it("no adult opens a conversation with a teen (Main or teen kind)", async () => {
    const { w, adults } = get();
    for (const [who, db] of adults) {
      expect((await db.rpc("open_conversation", { p_other: w.a.id })).error, who).not.toBeNull();
      expect((await db.rpc("open_teen_conversation", { p_other: w.a.id })).error, who).not.toBeNull();
    }
  });

  it("no adult writes into a teen conversation, friendship, comment, group or post", async () => {
    const { w, adults } = get();
    const code = await handleOf(w.a.id);
    for (const [who, db] of adults) {
      expect((await db.from("messages").insert({ conversation_id: w.conv, body: "hi" })).error, who).not.toBeNull();
      expect((await db.rpc("teen_request_friend", { p_handle_code: code })).error, who).not.toBeNull();
      expect((await db.from("teen_comments").insert({ post_id: w.post, body: "hi" })).error, who).not.toBeNull();
      expect((await db.from("teen_group_members").insert({ group_id: w.group })).error, who).not.toBeNull();
      expect((await db.from("teen_posts").insert({ kind: "hobby", body: "hi" })).error, who).not.toBeNull();
      expect((await db.from("teen_blocks").insert({ blocked_id: w.a.id })).error, who).not.toBeNull();
    }
  });

  it("no adult creates a parent link as the teen side", async () => {
    const { adults } = get();
    for (const [who, db] of adults) {
      const r = await db.rpc("create_parent_link", { p_email_hash: "0".repeat(64), p_token_hash: "1".repeat(64) });
      expect(r.error?.message, who).toContain("not_allowed");
    }
  });
}
