import { pitchCopy } from "@/lib/i18n/copy/pitch";
import { stagger } from "./nav";
import s from "./pitch.module.css";
import t from "./slides.module.css";

const c = pitchCopy.business;

export function BusinessSlide() {
  return (
    <>
      <h2 className={`${s.h2} ${s.reveal}`} style={stagger(0)}>{c.heading}</h2>
      <p className={`${s.small} ${s.reveal}`} style={stagger(1)}>{c.note}</p>
      <div className={t.biz}>
        <div className={`${t.free} ${s.reveal}`} style={stagger(2)}>{c.centre}</div>
        <ul className={t.streams}>
          {c.streams.map((st, i) => (
            <li key={st.name} className={`${t.stream} ${s.reveal}`} style={stagger(i + 3)}>
              <h3>{st.name}</h3>
              <p>{st.body}</p>
            </li>
          ))}
        </ul>
      </div>
      <p className={`${t.guard} ${s.reveal}`} style={stagger(8)}>{c.guardrails}</p>
    </>
  );
}
