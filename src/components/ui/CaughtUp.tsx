import { Icon } from "@/components/ui/Icon";
import { listsCopy } from "@/lib/i18n/copy/lists";

// End of a cursor list: nextCursor is null (AC-M2-12).
export function CaughtUp({ text = listsCopy.allCaughtUp }: { text?: string }) {
  return (
    <p role="status" className="py-6 text-center text-sm text-fg-muted">
      <Icon name="check" size={16} className="mr-1 inline align-[-3px]" />
      {text}
    </p>
  );
}
