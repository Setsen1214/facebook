// Verification fixtures: consent, draft request, two uploaded images, submit (AC-M1-30).
import { randomBytes } from "node:crypto";
import { admin, type Db } from "./admin";
import { CONSENT_VERSIONS } from "@/config/consent-versions";

/** Smallest valid PNG (1x1 gray). */
export const TINY_PNG = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010800000000" +
    "3a7e9b550000000a49444154789c6360000000020001e221bc330000000049454e44ae426082",
  "hex",
);

export const imageName = (uid: string, rid: string, kind: "front" | "selfie") =>
  `${uid}/${rid}/${kind}-${randomBytes(4).toString("hex")}.png`;

export async function giveConsent(db: Db, uid: string): Promise<void> {
  const { error } = await db.from("consents").insert({ user_id: uid, kind: "id_verification", version: CONSENT_VERSIONS.id_verification });
  if (error) throw new Error(`consent failed: ${error.message}`);
}

/** Inserts the owner's draft request and returns its id. */
export async function openDraft(db: Db, uid: string): Promise<string> {
  const { data, error } = await db.from("verification_requests").insert({ user_id: uid }).select("id").single();
  if (error || !data) throw new Error(`draft failed: ${error?.message}`);
  return data.id;
}

export async function upload(db: Db, name: string) {
  return db.storage.from("id-docs").upload(name, TINY_PNG, { contentType: "image/png", upsert: false });
}

/** Consent (once), draft, both uploads, submit. Returns request id and image paths. */
export async function submitRequest(db: Db, uid: string, consent = true) {
  if (consent) await giveConsent(db, uid);
  const rid = await openDraft(db, uid);
  const front = imageName(uid, rid, "front");
  const selfie = imageName(uid, rid, "selfie");
  for (const name of [front, selfie]) {
    const { error } = await upload(db, name);
    if (error) throw new Error(`upload failed: ${error.message}`);
  }
  const { error } = await db.rpc("submit_verification", { p_request: rid, p_front: front, p_selfie: selfie });
  if (error) throw new Error(`submit failed: ${error.message}`);
  return { rid, front, selfie };
}

/** 32-byte HMAC stand-in as a PostgREST bytea literal. */
export const fakeHmac = (seed = randomBytes(32)) => `\\x${seed.toString("hex")}`;

/** Removes a user's requests, verification row and stored objects (cleanup). */
export async function clearVerification(uid: string): Promise<void> {
  const db = admin();
  const { data: dirs } = await db.storage.from("id-docs").list(uid);
  for (const d of dirs ?? []) {
    const { data: files } = await db.storage.from("id-docs").list(`${uid}/${d.name}`);
    const names = (files ?? []).map((f) => `${uid}/${d.name}/${f.name}`);
    if (names.length) await db.storage.from("id-docs").remove(names);
  }
  await db.from("verification_requests").delete().eq("user_id", uid);
  await db.from("verifications").delete().eq("user_id", uid);
  await db.from("id_hashes").delete().eq("user_id", uid);
}
