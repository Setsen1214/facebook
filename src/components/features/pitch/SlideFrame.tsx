import type { ReactNode } from "react";
import { pitchCopy } from "@/lib/i18n/copy/pitch";
import s from "./pitch.module.css";

type Props = { index: number; total: number; label: string; children: ReactNode };

/** One full-viewport slide with its serial line, over the shared battlefield. */
export function SlideFrame({ index, total, label, children }: Props) {
  return (
    <section
      className={s.slide}
      aria-roledescription="slide"
      aria-label={`${index + 1} / ${total}: ${label}`}
    >
      <div className={s.inner}>
        <p className={s.serial} aria-hidden="true">
          {pitchCopy.nav.serial(index + 1, total)}
        </p>
        {children}
      </div>
    </section>
  );
}
