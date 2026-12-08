import type { IconName } from "@/components/ui/Icon";

/** Active when the path equals the item or is below it ("/" only matches itself). */
export function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Plain nav entry; the frame adds the icon. Teen accounts never get the Main links. */
export type NavLink = { href: string; label: string; icon: IconName };
type NavLabels = {
  home: string; search: string; market: string; news: string; messages: string; notifications: string;
  profile: string; settings: string; directory: string; scamCheck: string;
};
/** Navigation of the signed-in frame: `all` for the desktop sidebar, `bar` + `more` for mobile. */
export type NavSet = { all: NavLink[]; bar: NavLink[]; more: NavLink[] };

/** The mobile bottom bar holds at most this many entries, the "More" button included. */
export const MOBILE_BAR_MAX = 5;
const BAR = ["/feed", "/market", "/messages", "/notifications"];
const MORE = ["/search", "/directory", "/news", "/scam-check", "/settings"];

/**
 * Links of the signed-in frame. A teen-space account (it can reach /settings) gets only
 * its own home and settings; the real teen navigation comes with M5.
 */
export function navFor(me: { space: "main" | "teen"; handle: string }, t: NavLabels): NavSet {
  if (me.space === "teen") {
    const all: NavLink[] = [
      { href: "/teen", label: t.home, icon: "home" },
      { href: "/settings", label: t.settings, icon: "settings" },
    ];
    return { all, bar: all, more: [] };
  }
  const links: NavLink[] = [
    { href: "/feed", label: t.home, icon: "home" },
    { href: "/search", label: t.search, icon: "search" },
    { href: "/market", label: t.market, icon: "market" },
    { href: "/news", label: t.news, icon: "news" },
    { href: "/messages", label: t.messages, icon: "mail" },
    { href: "/notifications", label: t.notifications, icon: "bell" },
    { href: "/directory", label: t.directory, icon: "contacts" },
    { href: "/scam-check", label: t.scamCheck, icon: "shield" },
    { href: me.handle ? `/u/${me.handle}` : "/settings", label: t.profile, icon: "user" },
    { href: "/settings", label: t.settings, icon: "settings" },
  ];
  const all = links.filter((l, i, arr) => arr.findIndex((x) => x.href === l.href) === i);
  const pick = (hrefs: string[]) => hrefs.map((h) => all.find((l) => l.href === h)!);
  return { all, bar: pick(BAR), more: pick(MORE) };
}
