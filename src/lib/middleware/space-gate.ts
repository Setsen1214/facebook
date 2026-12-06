// Teen space gate for the proxy (spec features M5, AC-M5-01, AC-M5-02). Pure, no I/O.
// Only /teen and /parent are its business; every other path goes to sessionRedirect.
// Flag off: both areas show the coming-soon page to everyone, and nothing else there
// renders. Flag on: the coming-soon page sends to /teen; teens never see /parent;
// signed-out visitors of /parent go to /login, except /parent/accept, which explains
// that the parent must log in and open the link again.

export const COMING_SOON = "/teen/coming-soon";
export const PARENT_ACCEPT = "/parent/accept";

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

export type GateInput = { pathname: string; signedIn: boolean; space: "main" | "teen" | null; flagOn: boolean };

/** True when the proxy must read the teen_space flag for this path. */
export const isGatedPath = (pathname: string) => under(pathname, "/teen") || under(pathname, "/parent");

/** `null` when the path is not gated; otherwise the redirect target (`target: null` = render). */
export function spaceGate(input: GateInput): { target: string | null } | null {
  const { pathname, signedIn, space, flagOn } = input;
  if (!isGatedPath(pathname)) return null;
  if (!flagOn) return { target: under(pathname, COMING_SOON) ? null : COMING_SOON };
  if (under(pathname, COMING_SOON)) return { target: "/teen" };
  if (under(pathname, "/teen")) return null;
  if (!signedIn) return { target: under(pathname, PARENT_ACCEPT) ? null : "/login" };
  if (space === "teen") return { target: "/teen" };
  return { target: null };
}
