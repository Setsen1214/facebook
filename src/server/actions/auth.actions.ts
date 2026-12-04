"use server";

import { cookies, headers } from "next/headers";
import { clientIp } from "@/lib/hmac";
import { logger } from "@/lib/logger";
import { REF_COOKIE } from "@/lib/ref";
import { fail, failFromError } from "@/server/http";
import { login as loginUser } from "@/server/services/auth-login.service";
import { logout as logoutUser, logoutEverywhere as logoutAll } from "@/server/services/auth-password.service";
import { register as registerUser } from "@/server/services/auth-register.service";
import { fieldsFrom, loginSchema, registerSchema } from "@/server/validators/auth.schema";
import type { ApiResult } from "@/types/api";
import type { Empty, LoginResult, RegisterResult } from "@/types/auth";

// Thin adapters (spec 4.2): parse, call one service, return ok()/fail().
// Inputs are plain objects (forms nest "consents.*" before calling) or flat FormData.

const toObject = (input: unknown) => (input instanceof FormData ? Object.fromEntries(input) : input);

async function requestIp(): Promise<string> {
  return clientIp((await headers()).get("x-forwarded-for"));
}

async function guard<T>(name: string, run: () => Promise<ApiResult<T>>): Promise<ApiResult<T>> {
  try {
    return await run();
  } catch (error) {
    logger.error(`action.${name} failed`, { errorName: error instanceof Error ? error.name : "unknown" });
    return failFromError(error);
  }
}

export async function register(input: unknown): Promise<ApiResult<RegisterResult>> {
  const parsed = registerSchema.safeParse(toObject(input));
  if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  // The ref cookie (set by the proxy, AC-M1-24) becomes profile_private.ref_source.
  return guard("register", async () =>
    registerUser(parsed.data, { ip: await requestIp(), refSource: (await cookies()).get(REF_COOKIE)?.value ?? null }),
  );
}

export async function login(input: unknown): Promise<ApiResult<LoginResult>> {
  const parsed = loginSchema.safeParse(toObject(input));
  if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  return guard("login", async () => loginUser(parsed.data, { ip: await requestIp() }));
}

export async function logout(): Promise<ApiResult<Empty>> {
  return guard("logout", logoutUser);
}

export async function logoutEverywhere(): Promise<ApiResult<Empty>> {
  return guard("logoutEverywhere", logoutAll);
}
