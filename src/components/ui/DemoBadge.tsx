import { Badge } from "@/components/ui/Badge";
import { common } from "@/lib/i18n/copy/common";

// Visible "Demo" label on seeded demo content (AC-M6-16): users, posts, listings, outlets,
// articles, teen content and scam entries. Text, never colour alone; the title explains it.
export function DemoBadge({ className }: { className?: string }) {
  return (
    <Badge tone="warning" title={common.demoHint} data-testid="demo-badge" className={className}>
      {common.demo}
    </Badge>
  );
}
