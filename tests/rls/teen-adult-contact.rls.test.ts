import { afterAll, beforeAll, describe } from "vitest";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { adultContactCases } from "./harness/teen-contact";
import { setTeenFlag } from "./harness/teen-flag";
import { buildTeenWorld, worldUsers, type TeenWorld } from "./harness/teen-world";
import { dropTeenRetained } from "./harness/teen-retained";

// AC-M5-10 (orchestrator rule "no contact with adults"): no adult (unverified, verified,
// unlinked, or the linked parent) can open a conversation, message, friend, comment, join
// a teen group or post into the teen space. The cases live in harness/teen-contact.ts.
let w: TeenWorld, unverified: FreshUser, verified: FreshUser;

beforeAll(async () => {
  unverified = await socialUser("tcun", { verified: false });
  verified = await socialUser("tcve");
  await setTeenFlag(true);
  w = await buildTeenWorld("tac");
});
afterAll(async () => {
  await setTeenFlag(false);
  await dropAll([unverified, verified, ...worldUsers(w)]);
  await dropTeenRetained([w.conv]);
});

describe("adult contact matrix", () => {
  adultContactCases(() => ({
    w,
    adults: [["unverified adult", unverified.db], ["verified unlinked adult", verified.db], ["linked parent", w.parentA.db]],
  }));
});
