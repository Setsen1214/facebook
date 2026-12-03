import { getEnv, type Env } from "@/config/env";

// Feature flags (AC-M0-13). The DB row wins; the env value is the fallback when
// the row is missing or the DB cannot be read.
export const FLAGS = ["teen_space"] as const;

export type FlagName = (typeof FLAGS)[number];

export function isFlagName(value: string): value is FlagName {
  return (FLAGS as readonly string[]).includes(value);
}

/** Env default for each flag. */
export function flagDefault(name: FlagName, env: Pick<Env, "TEEN_SPACE_ENABLED"> = getEnv()): boolean {
  switch (name) {
    case "teen_space":
      return env.TEEN_SPACE_ENABLED;
  }
}

/** DB value when known (`null` = missing or unreadable), else the env default. */
export function resolveFlag(dbValue: boolean | null, envDefault: boolean): boolean {
  return dbValue ?? envDefault;
}
