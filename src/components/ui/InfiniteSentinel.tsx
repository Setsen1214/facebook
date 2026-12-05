"use client";

import { useEffect, useRef } from "react";

// Calls onVisible when the end of a list comes near the viewport (AC-M2-12). A new
// observer is made each time `disabled` turns false, so a sentinel that is still visible
// after a page loads triggers the next page at once. `margin` (px) is how near counts as
// near: 400 prefetches feeds early; a chat passes less so opening it never loads page 2.
type Props = { onVisible: () => void; disabled?: boolean; margin?: number };

export function InfiniteSentinel({ onVisible, disabled = false, margin = 400 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onVisible);
  useEffect(() => {
    callback.current = onVisible;
  });

  useEffect(() => {
    const node = ref.current;
    if (!node || disabled) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) callback.current();
    }, { rootMargin: `${margin}px 0px` });
    observer.observe(node);
    return () => observer.disconnect();
  }, [disabled, margin]);

  return <div ref={ref} aria-hidden="true" data-testid="list-sentinel" className="h-px" />;
}
