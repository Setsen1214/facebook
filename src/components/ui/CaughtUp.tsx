import { listsCopy } from "@/lib/i18n/mn/lists";

// End of a cursor list: nextCursor is null (AC-M2-12).
export function CaughtUp({ text = listsCopy.allCaughtUp }: { text?: string }) {
  return (
    <p role="status" className="py-6 text-center text-sm text-gray-700">
      <span aria-hidden="true">✓ </span>
      {text}
    </p>
  );
}
