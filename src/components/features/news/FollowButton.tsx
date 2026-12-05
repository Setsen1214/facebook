"use client";

import { useState, useTransition } from "react";
import { t } from "@/lib/i18n/format";
import { newsCopy as m } from "@/lib/i18n/mn/news";
import { followOutlet, unfollowOutlet } from "@/server/actions/news-outlets.actions";

// Follow or unfollow an outlet (AC-M4-05). The pressed state is announced; errors show inline.
export function FollowButton({ outletId, name, following }: { outletId: string; name: string; following: boolean }) {
  const [on, setOn] = useState(following);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function toggle() {
    start(async () => {
      const res = await (on ? unfollowOutlet : followOutlet)({ outletId });
      if (res.ok) {
        setOn(!on);
        setError(null);
      } else setError(res.error.message);
    });
  }

  return (
    <span className="flex flex-col gap-1">
      <button type="button" onClick={toggle} disabled={pending} aria-pressed={on}
        aria-label={t(on ? m.unfollowOutlet : m.followOutlet, { name })}
        className={`inline-flex min-h-11 items-center justify-center rounded-lg px-4 font-medium focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 disabled:opacity-60 ${on ? "bg-gray-100 text-gray-900 ring-1 ring-gray-300" : "bg-blue-700 text-white hover:bg-blue-800"}`}>
        {on ? m.unfollow : m.follow}
      </button>
      {error && <span role="alert" className="text-sm text-red-700">{error}</span>}
    </span>
  );
}
