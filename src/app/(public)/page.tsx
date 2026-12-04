import { cookies } from "next/headers";
import { LandingHero } from "@/components/features/growth/LandingHero";
import { VisitPing } from "@/components/features/growth/VisitPing";
import { WaitlistForm } from "@/components/features/growth/WaitlistForm";
import { Card } from "@/components/ui/Card";
import { Footer } from "@/components/layout/Footer";
import { growthCopy } from "@/lib/i18n/mn/growth";
import { parseRefSlug, REF_COOKIE } from "@/lib/ref";

// Landing page `/` (spec features M1 Part 2, AC-M1-23..25). The proxy sets the `ref` cookie
// for `?ref=<slug>` of an active source; the visit is counted once per browser per day.
type Props = { searchParams: Promise<{ ref?: string | string[] }> };

export default async function LandingPage({ searchParams }: Props) {
  const { ref } = await searchParams;
  const source = parseRefSlug(typeof ref === "string" ? ref : null) ?? parseRefSlug((await cookies()).get(REF_COOKIE)?.value);
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <main id="main" className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-4">
        <LandingHero />
        <Card title={growthCopy.waitlistTitle}>
          <p className="mb-3 text-sm text-gray-800">{growthCopy.waitlistBody}</p>
          <WaitlistForm />
        </Card>
      </main>
      <Footer />
      {source && <VisitPing source={source} />}
    </div>
  );
}
