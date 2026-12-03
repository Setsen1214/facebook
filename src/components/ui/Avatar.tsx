import { t } from "@/lib/i18n/format";
import { ui } from "@/lib/i18n/mn/ui";
import { cn } from "@/lib/utils";

export type AvatarSize = "sm" | "md" | "lg";

const SIZES: Record<AvatarSize, string> = {
  sm: "size-8 text-xs",
  md: "size-11 text-sm",
  lg: "size-16 text-lg",
};

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

export type AvatarProps = { name: string; src?: string | null; size?: AvatarSize; className?: string };

// Image when available, else initials. Both carry an accessible name.
export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  const label = t(ui.avatarOf, { name });
  const base = cn("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full", SIZES[size], className);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- signed Storage URLs; next/image added with media (M2)
    return <img src={src} alt={label} className={cn(base, "object-cover")} />;
  }
  return (
    <span role="img" aria-label={label} className={cn(base, "bg-blue-100 font-semibold text-blue-900")}>
      {initials(name)}
    </span>
  );
}
