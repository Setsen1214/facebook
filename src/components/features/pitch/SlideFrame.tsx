import type { ReactNode } from "react";
import { pitchCopy } from "@/lib/i18n/mn/pitch";
import s from "./pitch.module.css";

type Props = { index: number; total: number; label: string; dark?: boolean; children: ReactNode };

/** One full-viewport slide with its document border and serial line. */
export function SlideFrame({ index, total, label, dark = false, children }: Props) {
  return (
    <section
      className={`${s.slide} ${dark ? s.dark : ""}`}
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
