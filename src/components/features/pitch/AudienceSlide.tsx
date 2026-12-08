import { pitchCopy } from "@/lib/i18n/copy/pitch";
import { stagger } from "./nav";
import s from "./pitch.module.css";
import t from "./slides.module.css";

const c = pitchCopy.audience;

export function AudienceSlide() {
  return (
    <>
      <h2 className={`${s.h2} ${s.reveal}`} style={stagger(0)}>{c.heading}</h2>
      <p className={`${s.lead} ${s.reveal}`} style={stagger(1)}>{c.lead}</p>
      <ul className={t.segs}>
        {c.segments.map((seg, i) => (
          <li key={seg.who} className={`${t.seg} ${s.reveal}`} style={stagger(i + 2)}>
            <h3>{seg.who}</h3>
            <p>{seg.why}</p>
          </li>
        ))}
      </ul>
      <p className={`${t.beachhead} ${s.reveal}`} style={stagger(8)}>{c.beachhead}</p>
    </>
  );
}
