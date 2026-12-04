import Link from "next/link";
import { site } from "@/config/site";
import { growthCopy } from "@/lib/i18n/mn/growth";

// Landing hero (AC-M1-23): name, promise, three value points, register and login.
const action = "inline-flex min-h-11 items-center justify-center rounded-lg px-4 font-semibold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500";

export function LandingHero() {
  return (
    <section aria-labelledby="hero-title" className="flex flex-col gap-4">
      <p className="text-lg font-bold text-blue-800">{site.name}</p>
      <h1 id="hero-title" className="text-3xl font-bold text-gray-900">{growthCopy.heroTitle}</h1>
      <p className="text-gray-800">{growthCopy.heroBody}</p>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-gray-900">
        {growthCopy.points.map((p) => <li key={p}>{p}</li>)}
      </ul>
      <div className="flex flex-wrap gap-3">
        <Link href="/register" className={`${action} bg-blue-700 text-white hover:bg-blue-800`}>{growthCopy.register}</Link>
        <Link href="/login" className={`${action} border border-gray-400 bg-white text-gray-900 hover:bg-gray-50`}>{growthCopy.login}</Link>
      </div>
    </section>
  );
}
