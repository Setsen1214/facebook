import Image from "next/image";
import { pitchDramasCopy } from "@/lib/i18n/copy/pitch-dramas";
import d from "./dramas.module.css";
import { stagger } from "./nav";
import s from "./pitch.module.css";

const c = pitchDramasCopy.leaders;

/** Public officials, shown neutrally: their sourced positions, on neither side of the battle. */
export function LeadersSlide() {
  return (
    <>
      <h2 className={`${s.h2} ${s.reveal}`} style={stagger(0)}>{c.heading}</h2>
      <p className={`${s.lead} ${s.reveal}`} style={stagger(1)}>{c.lead}</p>
      <div className={d.leaders}>
        {c.people.map((p, i) => (
          <article key={p.name} className={`${d.leader} ${s.reveal}`} style={stagger(i + 2)}>
            <figure className={d.photo}>
              <Image src={p.photo} alt={p.name} width={240} height={300} />
              <figcaption>{p.credit}</figcaption>
            </figure>
            <div>
              <h3 className={d.name}>{p.name}</h3>
              <p className={d.office}>{p.office}</p>
              <ul className={d.positions}>
                {p.positions.map((pos) => (
                  <li key={pos}>{pos}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
      <p className={s.small}>{c.note}</p>
    </>
  );
}
