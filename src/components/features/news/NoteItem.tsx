import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/i18n/format";
import { newsNotesCopy as m } from "@/lib/i18n/mn/news-notes";
import type { NoteView } from "@/types/news";
import { NoteMenu } from "./NoteMenu";
import { NoteRating } from "./NoteRating";

// One context note: body, date, labels ("Demo", "needs more ratings") and, for verified
// raters who did not write it, the rating buttons.
export function NoteItem({ note, canRate }: { note: NoteView; canRate: boolean }) {
  return (
    <li data-testid="context-note" className="flex flex-col gap-2 rounded-lg border border-gray-200 bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="flex flex-wrap items-center gap-2 text-sm text-gray-700">
          <time dateTime={note.createdAt}>{formatDate(note.createdAt)}</time>
          {note.bridge !== "shown" && <Badge tone="info">{m.needsMore}</Badge>}
          {note.isDemo && <Badge tone="warning">{m.demo}</Badge>}
        </p>
        {!note.isMine && <NoteMenu noteId={note.id} />}
      </div>
      <p className="whitespace-pre-line text-gray-900">{note.body}</p>
      {canRate && !note.isMine && <NoteRating noteId={note.id} initial={note.myRating} />}
    </li>
  );
}
