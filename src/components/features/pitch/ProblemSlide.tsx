import { pitchCopy } from "@/lib/i18n/mn/pitch";
import { stagger } from "./nav";
import s from "./pitch.module.css";
import t from "./slides.module.css";

const c = pitchCopy.problem;

export function ProblemSlide() {
  return (
    <>
      <h2 className={`${s.h2} ${s.reveal}`} style={stagger(0)}>{c.heading}</h2>
      <div className={t.problemGrid}>
        <div className={s.reveal} style={stagger(1)}>
          <p className={t.stat}>{c.stat}</p>
          <p className={s.small}>{c.statLabel}</p>
        </div>
        <ul className={t.issues}>
          {c.items.map((item, i) => (
            <li key={item.title} className={s.reveal} style={stagger(i + 2)}>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
