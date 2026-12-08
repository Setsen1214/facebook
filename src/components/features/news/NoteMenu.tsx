"use client";

import { useState } from "react";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { ReportDialog } from "@/components/features/feed/ReportDialog";
import { newsNotesCopy as m } from "@/lib/i18n/copy/news-notes";

// Context note menu (AC-M4-10): report the note to the staff queue.
export function NoteMenu({ noteId }: { noteId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ActionMenu label={m.menu} items={[{ label: m.report, onSelect: () => setOpen(true) }]} />
      {open && <ReportDialog targetType="note" targetId={noteId} onClose={() => setOpen(false)} />}
    </>
  );
}
