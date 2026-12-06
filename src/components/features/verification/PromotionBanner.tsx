"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { notificationsCopy as m } from "@/lib/i18n/mn/dm";
import { verificationCopy } from "@/lib/i18n/mn/verification";
import { promotionNotice } from "@/server/actions/promotion.actions";

// Shown on /feed after the move from the teen space (AC-M5-18): verify to post and message.
// Asked after mount, so the feed never waits for it.
export function PromotionBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let live = true;
    void promotionNotice().then((v) => live && setShow(v));
    return () => {
      live = false;
    };
  }, []);
  if (!show) return null;
  return (
    <div role="status" className="mb-3 rounded-xl border-l-4 border-blue-700 bg-white p-4 text-gray-900">
      <p>{m.promotion}</p>
      <Link href="/verify" className="mt-2 inline-flex min-h-11 items-center rounded-lg bg-blue-700 px-4 font-semibold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
        {verificationCopy.title}
      </Link>
    </div>
  );
}
