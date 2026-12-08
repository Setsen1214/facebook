import { pitchDramasCopy } from "@/lib/i18n/copy/pitch-dramas";
import d from "./dramas.module.css";
import { stagger } from "./nav";
import s from "./pitch.module.css";

const c = pitchDramasCopy.dramas;

/** Two real social-media storms in Mongolia, told as battle reports. */
export function DramasSlide() {
  return (
    <>
      <h2 className={`${s.h2} ${s.reveal}`} style={stagger(0)}>{c.heading}</h2>
      <p className={`${s.lead} ${s.reveal}`} style={stagger(1)}>{c.lead}</p>
      <div className={d.reports}>
        {c.items.map((item, i) => (
          <article key={item.title} className={`${d.report} ${s.reveal}`} style={stagger(i * 2 + 2)}>
            <p className={d.when}>{item.when}</p>
            <h3 className={d.title}>{item.title}</h3>
            <p className={d.summary}>{item.summary}</p>
            <p className={d.angle}>
              <b>{c.angleLabel}</b> {item.angle}
            </p>
            <p className={d.fix}>
              <b>{c.fixLabel}</b> {item.fix}
            </p>
          </article>
        ))}
      </div>
      <p className={s.small}>{c.note}</p>
    </>
  );
}
