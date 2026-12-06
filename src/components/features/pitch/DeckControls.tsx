import { pitchCopy } from "@/lib/i18n/mn/pitch";
import s from "./pitch.module.css";

type Props = { index: number; total: number; dark: boolean; onGo: (i: number) => void };

const c = pitchCopy.nav;

/** Progress bar, slide counter and previous/next buttons. */
export function DeckControls({ index, total, dark, onGo }: Props) {
  const pct = total > 1 ? (index / (total - 1)) * 100 : 100;
  return (
    <>
      <div
        className={s.progress}
        role="progressbar"
        aria-label={c.label}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={index + 1}
      >
        <div className={s.progressFill} style={{ width: `${pct}%` }} />
      </div>
      <div className={`${s.controls} ${dark ? s.onDark : ""}`}>
        <p className={s.counter} aria-live="polite">{c.counter(index + 1, total)}</p>
        <p className={s.hint}>{c.hint}</p>
        <div className={s.buttons}>
          <button type="button" className={s.navBtn} onClick={() => onGo(index - 1)} disabled={index === 0} aria-label={c.prev}>
            <span aria-hidden="true">{"←"}</span>
          </button>
          <button type="button" className={s.navBtn} onClick={() => onGo(index + 1)} disabled={index === total - 1} aria-label={c.next}>
            <span aria-hidden="true">{"→"}</span>
          </button>
        </div>
      </div>
    </>
  );
}
