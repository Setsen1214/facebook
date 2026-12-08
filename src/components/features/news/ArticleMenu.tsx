"use client";

import { useState } from "react";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { ReportDialog } from "@/components/features/feed/ReportDialog";
import { newsCopy as m } from "@/lib/i18n/copy/news";

// Article menu (AC-M4-10): report the article; the report reaches the staff queue, where an
// upheld report can hide it (labels only, nothing is deleted).
export function ArticleMenu({ articleId }: { articleId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ActionMenu label={m.menu} items={[{ label: m.report, onSelect: () => setOpen(true) }]} />
      {open && <ReportDialog targetType="article" targetId={articleId} onClose={() => setOpen(false)} />}
    </>
  );
}
