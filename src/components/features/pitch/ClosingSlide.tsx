import { pitchCopy } from "@/lib/i18n/copy/pitch";
import l from "./laws.module.css";
import { stagger } from "./nav";
import s from "./pitch.module.css";
import t from "./slides.module.css";
import { Wings } from "./Wings";

const c = pitchCopy.closing;

export function ClosingSlide() {
  return (
    <>
      <div className={`${t.wordmarkWrap} ${l.closingMark}`}>
        <Wings />
        <p className={`${l.closingWord} ${s.reveal}`} style={stagger(0)}>{pitchCopy.title.wordmark}</p>
      </div>
      <h2 className={`${s.h2} ${s.reveal}`} style={stagger(1)}>{c.heading}</h2>
      <ul className={l.asks}>
        {c.asks.map((ask, i) => (
          <li key={ask} className={s.reveal} style={stagger(i + 2)}>{ask}</li>
        ))}
      </ul>
      <p className={`${l.demo} ${s.reveal}`} style={stagger(6)}>{c.demo}</p>
      <p className={s.small}>{pitchCopy.disclaimer}</p>
    </>
  );
}
