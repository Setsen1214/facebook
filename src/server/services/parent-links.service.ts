import "server-only";
import { getEnv } from "@/config/env";
import { CONSENT_VERSIONS } from "@/config/consent-versions";
import { teenMail } from "@/lib/i18n/copy/teen-mail";
import { hashParentEmail, hashParentToken, newParentToken } from "@/lib/parent-token";
import * as q from "@/server/db/queries/teen-links";
import { ok } from "@/server/http";
import { sendMail } from "@/server/services/mailer.service";
import { limited, viewer, type Db } from "@/server/services/viewer.service";
import { teenDbFail, teenFail } from "@/server/teen-errors";
import type { InviteParentInput, RespondParentLinkInput } from "@/server/validators/teen.schema";
import type { ApiResult } from "@/types/api";
import type { ParentLink, ParentLinkPreview } from "@/types/teen";

// Parent links (spec features M5, AC-M5-05..07). The parent email is used once to send the
// link and is never stored or logged: the DB gets SHA-256 hashes of the email and of a
// one-time token. Accepting needs the guardian consent and the birthdate attestation
// (checked again in respond_parent_link). Revoke works for the teen, the parent and staff.

export async function inviteParent(input: InviteParentInput): Promise<ApiResult<Record<string, never>>> {
  const who = await viewer();
  if (!who.ok) return who;
  const limit = await limited(who.data, "parent_invite");
  if (!limit.ok) return limit;
  const token = newParentToken();
  const { id, error } = await q.createLink(who.data.db, hashParentEmail(input.parentEmail), hashParentToken(token));
  if (error || !id) return teenDbFail(error);
  const name = await teenDisplayName(who.data.db, who.data.uid);
  const link = `${getEnv().SITE_URL}/parent/accept?token=${encodeURIComponent(token)}`;
  const sent = await sendMail({ to: input.parentEmail, subject: teenMail.subject, text: teenMail.body(name, link) });
  if (!sent.ok) {
    await q.revokeLink(who.data.db, id);
    return teenFail("mail_failed");
  }
  return ok({});
}

async function teenDisplayName(db: Db, uid: string): Promise<string> {
  const { data } = await db.from("teen_profiles").select("display_name").eq("user_id", uid).maybeSingle();
  return data?.display_name ?? "";
}

export async function previewParentLink(token: string): Promise<ApiResult<ParentLinkPreview>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { data, error } = await q.previewLink(who.data.db, hashParentToken(token));
  if (error || !data) return teenDbFail(error ?? { message: "invalid_token" });
  const r = data as Record<string, string>;
  return ok({ linkId: r.link_id ?? "", displayName: r.display_name ?? "", birthdate: r.birthdate ?? "", expiresAt: r.expires_at ?? "" });
}

export async function respondParentLink(input: RespondParentLinkInput): Promise<ApiResult<{ linkId: string }>> {
  const who = await viewer();
  if (!who.ok) return who;
  if (input.accept && (!input.attestBirthdate || !input.consent)) return teenFail("attestation_required");
  const { data, error } = await q.respondLink(
    who.data.db, hashParentToken(input.token), input.accept, input.attestBirthdate, CONSENT_VERSIONS.guardian,
  );
  if (error) return teenDbFail(error);
  return ok({ linkId: String(data ?? "") });
}

export async function revokeParentLink(linkId: string): Promise<ApiResult<Record<string, never>>> {
  const who = await viewer();
  if (!who.ok) return who;
  const error = await q.revokeLink(who.data.db, linkId);
  return error ? teenDbFail(error) : ok({});
}

/** The caller's links: as the teen (link status page) or as the parent (dashboard). */
export async function myParentLinks(role: "teen" | "parent"): Promise<ApiResult<ParentLink[]>> {
  const who = await viewer();
  if (!who.ok) return who;
  return ok(await q.selectLinks(who.data.db, role === "teen" ? "teen_id" : "parent_id", who.data.uid));
}
