import Image from "next/image";
import { pitchBattleCopy } from "@/lib/i18n/copy/pitch-battle";
import f from "./figures.module.css";
import { stagger } from "./nav";
import s from "./pitch.module.css";
import t from "./slides.module.css";
import { Wings } from "./Wings";

const c = pitchBattleCopy.champion;

/** The angel on our side: the show host who agreed to appear in the pitch. */
export function ChampionSlide() {
  return (
    <div className={t.championGrid}>
      <figure className={`${f.champion} ${s.reveal}`} style={stagger(1)}>
        <Wings />
        <Image className={f.portrait} src="/pitch/amaraa.jpg" alt={c.alt} width={834} height={900} priority />
        <figcaption className={s.small}>{c.credit}</figcaption>
      </figure>
      <div>
        <p className={`${t.eyebrow} ${t.left} ${s.reveal}`} style={stagger(0)}>{c.eyebrow}</p>
        <h2 className={`${s.h2} ${s.reveal}`} style={stagger(1)}>{c.heading}</h2>
        <p className={`${t.championName} ${s.reveal}`} style={stagger(2)}>
          {c.name}
          <span>{c.role}</span>
        </p>
        <p className={`${s.lead} ${s.reveal}`} style={stagger(3)}>{c.body}</p>
        <ul className={t.pledges}>
          {c.pledges.map((p, i) => (
            <li key={p} className={s.reveal} style={stagger(i + 4)}>{p}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
