"use client";

import { useEffect, useRef } from "react";

// Calls onVisible when the end of a list comes near the viewport (AC-M2-12). A new
// observer is made each time `disabled` turns false, so a sentinel that is still visible
// after a page loads triggers the next page at once.
export function InfiniteSentinel({ onVisible, disabled = false }: { onVisible: () => void; disabled?: boolean }) {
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
    }, { rootMargin: "400px 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [disabled]);

  return <div ref={ref} aria-hidden="true" data-testid="list-sentinel" className="h-px" />;
}
