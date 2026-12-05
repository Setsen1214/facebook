/** Active when the path equals the item or is below it ("/" only matches itself). */
export function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Plain nav entry; the frame adds the icon. Teen accounts never get the Main links. */
export type NavLink = { href: string; label: string; icon: string };
type NavLabels = { home: string; search: string; market: string; news: string; messages: string; notifications: string; profile: string; settings: string };

/**
 * Links of the signed-in frame. A teen-space account (it can reach /settings) gets only
 * its own home and settings; the real teen navigation comes with M5.
 */
export function navFor(me: { space: "main" | "teen"; handle: string }, t: NavLabels): NavLink[] {
  if (me.space === "teen") {
    return [
      { href: "/teen", label: t.home, icon: "🏠" },
      { href: "/settings", label: t.settings, icon: "⚙" },
    ];
  }
  return [
    { href: "/feed", label: t.home, icon: "🏠" },
    { href: "/search", label: t.search, icon: "🔍" },
    { href: "/market", label: t.market, icon: "🛒" },
    { href: "/news", label: t.news, icon: "📰" },
    { href: "/messages", label: t.messages, icon: "✉" },
    { href: "/notifications", label: t.notifications, icon: "🔔" },
    { href: me.handle ? `/u/${me.handle}` : "/settings", label: t.profile, icon: "👤" },
  ];
}
