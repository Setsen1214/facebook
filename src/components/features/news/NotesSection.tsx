import { LockedAction } from "@/components/features/verification/LockedAction";
import { newsNotesCopy as m } from "@/lib/i18n/mn/news-notes";
import type { ArticleNotes } from "@/types/news";
import { NoteForm } from "./NoteForm";
import { NoteItem } from "./NoteItem";

// Context notes of an article (AC-M4-06, AC-M4-07). Readers see only notes that passed the
// bridging check. Verified users also see notes that still need ratings, labelled so,
// and rate them. Authors see their own note with its state. Nothing is ever deleted here.
export function NotesSection({ articleId, notes }: { articleId: string; notes: ArticleNotes }) {
  const rater = notes.viewerVerified;
  return (
    <section aria-labelledby="notes-heading" className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
      <h2 id="notes-heading" className="text-lg font-semibold text-gray-900">{m.title}</h2>
      <p className="text-sm text-gray-700">{m.intro}</p>
      {notes.shown.length === 0 ? (
        <p className="text-gray-900">{m.none}</p>
      ) : (
        <ul className="flex flex-col gap-2">{notes.shown.map((n) => <NoteItem key={n.id} note={n} canRate={rater} />)}</ul>
      )}
      {notes.mine && notes.mine.bridge !== "shown" && (
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold text-gray-900">{m.yours}</h3>
          <p className="text-sm text-gray-700">{m.yoursPending}</p>
          <ul><NoteItem note={notes.mine} canRate={false} /></ul>
        </div>
      )}
      {notes.needsRating.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold text-gray-900">{m.needsMoreTitle}</h3>
          <p className="text-sm text-gray-700">{m.needsMoreHint}</p>
          <ul className="flex flex-col gap-2">{notes.needsRating.map((n) => <NoteItem key={n.id} note={n} canRate />)}</ul>
        </div>
      )}
      {notes.canAdd && (
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold text-gray-900">{m.add}</h3>
          <NoteForm articleId={articleId} />
        </div>
      )}
      {!rater && <LockedAction hint={m.lockedBody}>{m.add}</LockedAction>}
    </section>
  );
}
