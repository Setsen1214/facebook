import { Badge } from "@/components/ui/Badge";
import { feedCopy } from "@/lib/i18n/copy/feed";
import type { PostKind } from "@/types/post";

// Labeled tag for supplier, partner and employee posts (AC-M2-05). Plain posts get none.
export function PostKindTag({ kind }: { kind: PostKind }) {
  if (kind === "post") return null;
  return (
    <Badge tone="info" data-testid="post-kind">
      <span className="sr-only">{feedCopy.postKind}: </span>
      {feedCopy.kinds[kind]}
    </Badge>
  );
}
