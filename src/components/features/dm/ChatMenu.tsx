"use client";

import { useState } from "react";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { ReportDialog } from "@/components/features/feed/ReportDialog";
import { dmCopy as m } from "@/lib/i18n/copy/dm";
import { block, unblock } from "@/server/actions/social.actions";

// Chat header menu (AC-M2-25): block or unblock the peer, report. A report names the
// peer's latest message, so the server attaches the last 20 messages for staff; with no
// message to name it reports the profile.
type Props = { peerId: string; blocked: boolean; reportMessageId: string | null; onBlockedChange: (blocked: boolean) => void; onError: (m: string) => void };

export function ChatMenu({ peerId, blocked, reportMessageId, onBlockedChange, onError }: Props) {
  const [reporting, setReporting] = useState(false);

  async function toggleBlock() {
    const res = await (blocked ? unblock : block)({ userId: peerId });
    if (res.ok) onBlockedChange(!blocked);
    else onError(res.error.message);
  }

  return (
    <>
      <ActionMenu label={m.menu} items={[
        { label: blocked ? m.unblock : m.block, danger: !blocked, onSelect: () => void toggleBlock() },
        { label: m.report, onSelect: () => setReporting(true) },
      ]} />
      {reporting && (
        <ReportDialog targetType={reportMessageId ? "message" : "profile"} targetId={reportMessageId ?? peerId} onClose={() => setReporting(false)} />
      )}
    </>
  );
}
