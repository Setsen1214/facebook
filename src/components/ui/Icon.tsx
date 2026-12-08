import {
  ArrowLeft, ArrowRight, Bell, BookUser, Check, Heart, House, Image as ImageIcon, Languages, Mail, Menu,
  MessageCircle, Monitor, Moon, Newspaper, RefreshCw, Repeat2, Search, Settings, ShieldCheck, ShoppingBag,
  Smile, Star, Sun, User, UserPlus, Users, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

// The one icon set of the app (Lucide, outline). Icons inherit currentColor, so states come
// from text colour. Stroke tracks the label weight: 1.75 beside regular text, 2.25 when active.
const ICONS = {
  "arrow-left": ArrowLeft, "arrow-right": ArrowRight, bell: Bell, contacts: BookUser, check: Check,
  heart: Heart, home: House, image: ImageIcon, languages: Languages, mail: Mail, menu: Menu,
  comment: MessageCircle, monitor: Monitor, moon: Moon, news: Newspaper, refresh: RefreshCw,
  repost: Repeat2, search: Search, settings: Settings, shield: ShieldCheck, market: ShoppingBag,
  smile: Smile, star: Star, sun: Sun, user: User, "user-plus": UserPlus, users: Users,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

type Props = {
  name: IconName;
  size?: number;
  strong?: boolean;
  filled?: boolean;
  className?: string;
};

/** Decorative icon: always aria-hidden; the control beside it carries the accessible name. */
export function Icon({ name, size = 20, strong = false, filled = false, className }: Props) {
  const Svg = ICONS[name];
  return (
    <Svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      strokeWidth={strong ? 2.25 : 1.75}
      fill={filled ? "currentColor" : "none"}
      className={cn("shrink-0", className)}
    />
  );
}
