"use client";

import { useRef, useState } from "react";
import { toggleLike } from "@/server/actions/likes.actions";

// Like toggle with an optimistic count (AC-M2-07). A second tap while the first is in
// flight is ignored, so a double-submit never sends two requests; the server's
// { liked, count } wins, and a failure restores the previous state.

type LikeState = { liked: boolean; count: number };

export function useToggleLike(targetType: "post" | "comment", targetId: string, initial: LikeState) {
  const [state, setState] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  async function toggle() {
    if (busy.current) return;
    busy.current = true;
    const previous = state;
    setError(null);
    setState({ liked: !previous.liked, count: Math.max(0, previous.count + (previous.liked ? -1 : 1)) });
    const res = await toggleLike({ targetType, targetId });
    busy.current = false;
    if (res.ok) setState(res.data);
    else {
      setState(previous);
      setError(res.error.message);
    }
  }

  return { ...state, error, toggle };
}
