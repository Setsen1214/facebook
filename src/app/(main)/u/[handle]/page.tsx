import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InviteSummary } from "@/components/features/invites/InviteSummary";
import { ProfileHeader } from "@/components/features/profile/ProfileHeader";
import { ProfileTabs } from "@/components/features/profile/ProfileTabs";
import { profileCopy } from "@/lib/i18n/mn/profile";
import { listOwnerBusinesses } from "@/server/services/businesses.service";
import { getProfileByHandle } from "@/server/services/profiles.service";
import { getTrust } from "@/server/services/trust.service";

// /u/[handle] (spec features M2, AC-M2-01, AC-M2-14..16, AC-M1-40). A profile hidden by a
// block, ban or the teen space is NOT_FOUND (404). The trust score comes with it (AC-M3-07).
type Props = { params: Promise<{ handle: string }> };

export const metadata: Metadata = { robots: { index: false } };

export default async function ProfilePage({ params }: Props) {
  const { handle } = await params;
  const profile = await getProfileByHandle(decodeURIComponent(handle));
  if (!profile.ok) {
    if (profile.error.code === "NOT_FOUND") notFound();
    throw new Error(profileCopy.notFound);
  }
  const [businesses, trust] = await Promise.all([listOwnerBusinesses(profile.data.id), getTrust(profile.data.id)]);
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-xl px-3 focus:outline-none sm:px-0">
      <ProfileHeader profile={profile.data} trust={trust.ok ? trust.data : null} />
      {profile.data.isSelf ? <InviteSummary /> : null}
      <ProfileTabs userId={profile.data.id} businesses={businesses.ok ? businesses.data : []} />
    </main>
  );
}
