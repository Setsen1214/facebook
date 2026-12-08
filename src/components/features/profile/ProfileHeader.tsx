"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { ReportDialog } from "@/components/features/feed/ReportDialog";
import { profileCopy as m } from "@/lib/i18n/copy/profile";
import { openConversation } from "@/server/actions/messages.actions";
import { block, follow, mute, unblock, unfollow, unmute } from "@/server/actions/social.actions";
import type { TrustView } from "@/types/market";
import type { ProfileView } from "@/types/profile";
import { EditProfileForm } from "./EditProfileForm";
import { TrustPanel } from "./TrustPanel";

// Profile header (AC-M2-01, AC-M2-14..16, AC-M1-40): avatar, name with badge, bio, city;
// own profile: edit and privacy link; others: follow, message, mute, block, report.
// The trust score with its explanation sits under the bio (AC-M3-07).
type Rel = { following: boolean; muted: boolean; blockedByMe: boolean };
type Action = (input: unknown) => Promise<{ ok: boolean; error?: { message: string } }>;

export function ProfileHeader({ profile, trust = null }: { profile: ProfileView; trust?: TrustView | null }) {
  const router = useRouter();
  const [rel, setRel] = useState<Rel>({ following: profile.following, muted: profile.muted, blockedByMe: profile.blockedByMe });
  const [dialog, setDialog] = useState<"edit" | "report" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: Action, next: Partial<Rel>) {
    setBusy(true);
    setError(null);
    const res = await action({ userId: profile.id });
    setBusy(false);
    if (res.ok) setRel((r) => ({ ...r, ...next, ...(next.blockedByMe ? { following: false } : {}) }));
    else setError(res.error?.message ?? "");
  }

  async function message() {
    const res = await openConversation({ userId: profile.id });
    if (res.ok) router.push(`/messages/${res.data.conversationId}`);
    else setError(res.error.message);
  }

  return (
    <section aria-labelledby="profile-name" className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-start gap-4">
        <Avatar name={profile.displayName} src={profile.avatarUrl} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 id="profile-name" className="flex flex-wrap items-center gap-2 text-xl font-bold text-fg">
            {profile.displayName}
            {profile.verified && <VerifiedBadge />}
            {profile.isDemo && <DemoBadge />}
          </h1>
          <p className="text-sm text-fg-muted">@{profile.handle}{profile.city && <> · {profile.city}</>}</p>
        </div>
        {!profile.isSelf && (
          <ActionMenu label={m.menu} items={[
            rel.muted ? { label: m.unmute, onSelect: () => void run(unmute, { muted: false }) } : { label: m.mute, onSelect: () => void run(mute, { muted: true }) },
            rel.blockedByMe ? { label: m.unblock, onSelect: () => void run(unblock, { blockedByMe: false }) } : { label: m.block, danger: true, onSelect: () => void run(block, { blockedByMe: true }) },
            { label: m.report, onSelect: () => setDialog("report") },
          ]} />
        )}
      </div>
      {profile.bio && <p className="mt-3 whitespace-pre-wrap break-words text-fg">{profile.bio}</p>}
      <div className="mt-3"><TrustPanel trust={trust} /></div>
      {rel.blockedByMe && <p role="status" className="mt-3 rounded bg-warning-soft p-2 text-sm text-warning-fg">{m.blockedNotice}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {profile.isSelf ? (
          <>
            <Button variant="secondary" onClick={() => setDialog("edit")}>{m.edit}</Button>
            <Link href="/settings/privacy" className="inline-flex min-h-11 items-center px-3 text-link underline">{m.privacy}</Link>
          </>
        ) : !rel.blockedByMe && (
          <>
            <Button aria-pressed={rel.following} variant={rel.following ? "secondary" : "primary"} loading={busy}
              onClick={() => void (rel.following ? run(unfollow, { following: false }) : run(follow, { following: true }))}>
              {rel.following ? m.unfollow : m.follow}
            </Button>
            <Button variant="secondary" onClick={() => void message()}>{m.message}</Button>
          </>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      {dialog === "edit" && <EditProfileForm profile={profile} onClose={() => setDialog(null)} />}
      {dialog === "report" && <ReportDialog targetType="profile" targetId={profile.id} onClose={() => setDialog(null)} />}
    </section>
  );
}
