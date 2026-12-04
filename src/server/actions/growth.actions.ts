"use server";

import { cookies, headers } from "next/headers";
import { clientIp } from "@/lib/hmac";
import { logger } from "@/lib/logger";
import { REF_COOKIE } from "@/lib/ref";
import { fail, failFromError } from "@/server/http";
import * as svc from "@/server/services/growth.service";
import { fieldsFrom } from "@/server/validators/auth.schema";
import { sourceSchema, waitlistSchema } from "@/server/validators/growth.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";

// Thin adapters (spec 4.2) for the waitlist (anonymous) and source creation (admin).

const toObject = (input: unknown) => (input instanceof FormData ? Object.fromEntries(input) : input);

async function guard<T>(name: string, run: () => Promise<ApiResult<T>>): Promise<ApiResult<T>> {
  try {
    return await run();
  } catch (error) {
    logger.error(`action.${name} failed`, { errorName: error instanceof Error ? error.name : "unknown" });
    return failFromError(error);
  }
}

export async function submitWaitlist(input: unknown): Promise<ApiResult<Empty>> {
  const parsed = waitlistSchema.safeParse(toObject(input));
  if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  return guard("submitWaitlist", async () => {
    const ip = clientIp((await headers()).get("x-forwarded-for"));
    const ref = (await cookies()).get(REF_COOKIE)?.value;
    return svc.submitWaitlist(parsed.data, { ip, ref });
  });
}

export async function createSource(input: unknown): Promise<ApiResult<{ id: string }>> {
  const parsed = sourceSchema.safeParse(toObject(input));
  if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  return guard("createSource", () => svc.createSource(parsed.data));
}
