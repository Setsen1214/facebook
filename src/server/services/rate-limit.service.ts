import "server-only";
import { getEnv } from "@/config/env";
import { emailHash, ipHash } from "@/lib/hmac";
import { DAY, HOUR, MINUTE } from "@/lib/constants";
import { fail } from "@/server/http";
import { getServiceClient } from "@/server/db/service-client";
import type { ApiResult } from "@/types/api";

// Postgres fixed-window limits (spec 6 C1, data 10.1, AC-M0-07).
// Anonymous actors: service client + hashed subject (whitelisted, spec 4.3).
// Authenticated actors: pass the request-scoped client; the DB forces subject = auth.uid().
export const LIMITS = {
  login_fail_email: { windowSec: 15 * MINUTE, max: 5 },
  login_fail_ip: { windowSec: 15 * MINUTE, max: 5 },
  register: { windowSec: HOUR, max: 5 },
  waitlist: { windowSec: HOUR, max: 5 },
  visit: { windowSec: HOUR, max: 60 },
  password_reset: { windowSec: HOUR, max: 5 },
  resend_verification: { windowSec: HOUR, max: 5 },
  report: { windowSec: HOUR, max: 10 },
  message: { windowSec: MINUTE, max: 30 },
  post: { windowSec: HOUR, max: 20 },
  comment: { windowSec: HOUR, max: 60 },
  scam_report: { windowSec: DAY, max: 5 },
  listing: { windowSec: DAY, max: 20 },
  scam_check: { windowSec: MINUTE, max: 30 },
  verification_submit: { windowSec: DAY, max: 5 },
  export: { windowSec: DAY, max: 3 },
  outlet_apply: { windowSec: DAY, max: 3 },
  note: { windowSec: DAY, max: 10 },
  note_rate: { windowSec: HOUR, max: 60 },
  parent_invite: { windowSec: DAY, max: 5 },
  teen_friend_request: { windowSec: HOUR, max: 20 },
  teen_post: { windowSec: HOUR, max: 10 },
  teen_comment: { windowSec: HOUR, max: 30 },
  teen_message: { windowSec: MINUTE, max: 20 },
  teen_group: { windowSec: DAY, max: 3 },
} as const;

export type LimitScope = keyof typeof LIMITS;
export type RateDecision = { allowed: boolean; remaining: number; retryAfterSec: number };

type RpcName = "check_rate_limit" | "peek_rate_limit";
type RpcClient = { rpc: ReturnType<typeof getServiceClient>["rpc"] };

/** Parses the jsonb result. Anything unexpected fails closed (denied). */
export function toDecision(raw: unknown): RateDecision {
  const r = (raw ?? {}) as Record<string, unknown>;
  if (typeof r.allowed !== "boolean") return { allowed: false, remaining: 0, retryAfterSec: 60 };
  return {
    allowed: r.allowed,
    remaining: Number(r.remaining) || 0,
    retryAfterSec: Number(r.retry_after_sec) || 0,
  };
}

async function call(fn: RpcName, scope: LimitScope, subject: string, client?: RpcClient) {
  const { windowSec, max } = LIMITS[scope];
  const db = client ?? getServiceClient();
  const { data, error } = await db.rpc(fn, { scope, subject, window_sec: windowSec, max });
  if (error) throw new Error(`rate limit ${fn} failed`);
  return toDecision(data);
}

/** Counts one event and returns the decision. */
export function checkLimit(scope: LimitScope, subject: string, client?: RpcClient) {
  return call("check_rate_limit", scope, subject, client);
}

/** Reads the decision without counting (login: blocked once failures reach max). */
export function peekLimit(scope: LimitScope, subject: string, client?: RpcClient) {
  return call("peek_rate_limit", scope, subject, client);
}

/** Deletes the counters of one subject (login success clears the email key). */
export async function clearLimit(scope: LimitScope, subject: string): Promise<void> {
  const { error } = await getServiceClient().from("rate_limits").delete().eq("key", `${scope}:${subject}`);
  if (error) throw new Error("rate limit clear failed");
}

/** Subjects for anonymous actors; raw IPs and emails never reach the DB. */
export const subjects = {
  ip: (ip: string) => ipHash(ip, getEnv().IP_HASH_SALT),
  email: (email: string) => emailHash(email, getEnv().IP_HASH_SALT),
};

export function rateLimited(decision: RateDecision): ApiResult<never> {
  return fail("RATE_LIMITED", { retryAfterSec: decision.retryAfterSec });
}
