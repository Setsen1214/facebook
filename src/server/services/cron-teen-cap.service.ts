import "server-only";
import { getEnv } from "@/config/env";
import { getServiceClient } from "@/server/db/service-client";

// Teen signup cap (AC-M5-16): a system job with the service role (whitelisted name, spec
// 4.3). It syncs teen_signup_state.cap to env TEEN_SIGNUP_CAP and reports whether a slot
// is free. The atomic check itself is in the signup trigger (take_teen_signup_slot); this
// only lets the register service show the waiting message, since GoTrue hides trigger
// errors. No user data is read or written.

export async function teenSignupOpen(): Promise<boolean> {
  const db = getServiceClient();
  const synced = await db.rpc("set_teen_signup_cap", { p_cap: getEnv().TEEN_SIGNUP_CAP });
  if (synced.error) throw new Error("teen-cap: sync failed");
  const { data, error } = await db.rpc("teen_signup_open");
  if (error) throw new Error("teen-cap: check failed");
  return data === true;
}
