import Link from "next/link";
import { Fragment } from "react";
import { linkify } from "@/lib/linkify";
import { cn } from "@/lib/utils";

// User text as React text only (AC-M2-28): hashtags link to search (AC-M2-09), allowlisted
// http(s) links get rel="nofollow noopener noreferrer ugc". Never HTML.
export function PostBody({ text, className }: { text: string; className?: string }) {
  if (!text) return null;
  return (
    <p className={cn("whitespace-pre-wrap break-words text-gray-900", className)}>
      {linkify(text).map((seg, i) =>
        seg.kind === "text" ? (
          <Fragment key={i}>{seg.text}</Fragment>
        ) : seg.kind === "tag" ? (
          <Link key={i} href={seg.href} className="font-medium text-blue-800 underline-offset-2 hover:underline">
            {seg.text}
          </Link>
        ) : (
          <a key={i} href={seg.href} rel={seg.rel} target="_blank" className="break-all text-blue-800 underline underline-offset-2">
            {seg.text}
          </a>
        ),
      )}
    </p>
  );
}
