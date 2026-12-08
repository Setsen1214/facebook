import type { Metadata } from "next";
import { FriendList } from "@/components/features/teen/FriendList";
import { FriendRequestForm } from "@/components/features/teen/FriendRequestForm";
import { Card } from "@/components/ui/Card";
import { teenSocialCopy as m } from "@/lib/i18n/copy/teen-social";
import { myFriends } from "@/server/services/teen-friends.service";
import { myTeenProfile } from "@/server/services/teen-profile.service";

// /teen/friends (spec features M5, AC-M5-09): own handle code, add by code, requests, friends.
export function generateMetadata(): Metadata {
  return { title: m.friendsTitle, robots: { index: false } };
}

export default async function TeenFriendsPage() {
  const [profile, friends] = await Promise.all([myTeenProfile(), myFriends()]);
  const data = friends.ok ? friends.data : { friends: [], requests: [] };
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 flex flex-col gap-3 focus:outline-none">
      <h1 className="text-xl font-bold tracking-tight text-fg">{m.friendsTitle}</h1>
      {profile.ok && profile.data.handleCode && (
        <Card title={m.myCode}>
          <p className="font-mono text-2xl tracking-widest text-fg">{profile.data.handleCode}</p>
          <p className="text-sm text-fg-muted">{m.myCodeHint}</p>
        </Card>
      )}
      <Card title={m.addTitle}><FriendRequestForm /></Card>
      <FriendList friends={data.friends} requests={data.requests} />
    </main>
  );
}
