"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { teenSocialCopy as m } from "@/lib/i18n/mn/teen-social";
import { openTeenConversation, removeFriend, respondFriend } from "@/server/actions/teen-social.actions";
import type { ApiResult } from "@/types/api";
import type { TeenFriend, TeenFriendRequest } from "@/types/teen";

// Accepted friends (message, remove) and pending requests (accept, decline) (AC-M5-09, AC-M5-11).
export function FriendList({ friends, requests }: { friends: TeenFriend[]; requests: TeenFriendRequest[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  async function run<T>(p: Promise<ApiResult<T>>, then?: (data: T) => void) {
    const res = await p;
    if (!res.ok) return setError(res.error.fields?.form ?? res.error.message);
    setError(null);
    if (then) then(res.data);
    else router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {requests.length > 0 && (
        <section aria-label={m.requestsTitle}>
          <h2 className="mb-2 font-semibold text-gray-900">{m.requestsTitle}</h2>
          <ul className="flex flex-col gap-2">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-white p-3">
                <span className="font-medium">{r.displayName}</span>
                <span className="text-sm text-gray-700">{r.incoming ? m.incoming : m.outgoing}</span>
                {r.incoming && (
                  <span className="ml-auto flex gap-2">
                    <Button size="sm" onClick={() => void run(respondFriend({ id: r.id, accept: true }))}>{m.accept}</Button>
                    <Button size="sm" variant="secondary" onClick={() => void run(respondFriend({ id: r.id, accept: false }))}>{m.decline}</Button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {friends.length === 0 ? <p className="text-gray-800">{m.noFriends}</p> : (
        <ul aria-label={m.friendsTitle} className="flex flex-col gap-2">
          {friends.map((f) => (
            <li key={f.userId} className="flex flex-wrap items-center gap-2 rounded-lg bg-white p-3">
              <span className="font-medium">{f.displayName}</span>
              <span className="ml-auto flex gap-2">
                <Button size="sm" onClick={() => void run(openTeenConversation({ userId: f.userId }), (d) => router.push(`/teen/messages?c=${d.conversationId}`))}>{m.message}</Button>
                <Button size="sm" variant="secondary" onClick={() => void run(removeFriend({ userId: f.userId }))}>{m.remove}</Button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
