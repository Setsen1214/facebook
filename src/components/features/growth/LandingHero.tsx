import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";
import { growthCopy } from "@/lib/i18n/copy/growth";
import { cn } from "@/lib/utils";

// Landing hero (AC-M1-23): promise, three value points, register and login.
const action = cn(
  "inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-semibold",
  "transition-[background-color,scale] duration-150 ease-out active:scale-[0.96] motion-reduce:active:scale-100",
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
);
const POINT_ICONS: IconName[] = ["shield", "search", "user"];

export function LandingHero() {
  return (
    <section aria-labelledby="hero-title" className="flex flex-col gap-10">
      <div className="flex flex-col items-start gap-5">
        <h1 id="hero-title" className="max-w-[16ch] text-balance text-4xl font-bold leading-[1.05] tracking-tight text-fg sm:text-6xl">
          {growthCopy.heroTitle}
        </h1>
        <p className="max-w-[52ch] text-pretty text-lg leading-relaxed text-fg-muted">{growthCopy.heroBody}</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/register" className={cn(action, "bg-primary text-primary-fg shadow-md hover:bg-primary-hover")}>{growthCopy.register}</Link>
          <Link href="/login" className={cn(action, "border border-line-strong/60 bg-surface text-fg hover:bg-surface-2")}>{growthCopy.login}</Link>
        </div>
      </div>
      <ul className="grid gap-3 sm:grid-cols-3">
        {growthCopy.points.map((p, i) => (
          <li key={p} className="flex flex-col gap-3 rounded-2xl border border-transparent bg-surface p-5 shadow-sm">
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-fg">
              <Icon name={POINT_ICONS[i] ?? "check"} size={20} />
            </span>
            <p className="text-[15px] font-medium leading-snug text-fg">{p}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
