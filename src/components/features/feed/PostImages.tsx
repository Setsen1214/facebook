import { t } from "@/lib/i18n/format";
import { feedCopy } from "@/lib/i18n/mn/feed";
import { cn } from "@/lib/utils";
import type { PostImage } from "@/types/post";

// Up to 4 post images in a grid (AC-M2-04). Lazy loaded; each has a numbered alt text.
export function PostImages({ images, compact = false }: { images: PostImage[]; compact?: boolean }) {
  if (images.length === 0) return null;
  return (
    <ul aria-label={feedCopy.imagesLabel} className={cn("mt-3 grid gap-1 overflow-hidden rounded-lg", images.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
      {images.map((img, i) => (
        <li key={img.url}>
          {/* eslint-disable-next-line @next/next/no-img-element -- public Storage URLs; no image optimizer configured */}
          <img
            src={img.url}
            alt={t(feedCopy.imageAlt, { n: i + 1 })}
            loading="lazy"
            className={cn("w-full bg-gray-100 object-cover", compact ? "h-32" : images.length > 1 ? "h-40 sm:h-56" : "max-h-[28rem]")}
          />
        </li>
      ))}
    </ul>
  );
}
