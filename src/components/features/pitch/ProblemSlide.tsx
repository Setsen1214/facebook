import { pitchCopy } from "@/lib/i18n/copy/pitch";
import { pitchBattleCopy } from "@/lib/i18n/copy/pitch-battle";
import { BotCard } from "./BotCard";
import { stagger } from "./nav";
import s from "./pitch.module.css";
import t from "./slides.module.css";

const c = pitchCopy.problem;
const bots = pitchBattleCopy.bots;

export function ProblemSlide() {
  return (
    <>
      <h2 className={`${s.h2} ${s.reveal}`} style={stagger(0)}>{c.heading}</h2>
      <div className={t.problemGrid}>
        <div>
          <div className={s.reveal} style={stagger(1)}>
            <p className={t.stat}>{c.stat}</p>
            <p className={s.small}>{c.statLabel}</p>
          </div>
          <dl className={t.facts}>
            {c.facts.map((f, i) => (
              <div key={f.n} className={s.reveal} style={stagger(i + 2)}>
                <dt>{f.n}</dt>
                <dd>{f.label}</dd>
              </div>
            ))}
          </dl>
          <ul className={t.issues}>
            {c.items.map((item, i) => (
              <li key={item.title} className={s.reveal} style={stagger(i + 2)}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className={t.swarm}>
          <p className={t.swarmLabel}>{bots.label}</p>
          {bots.items.map((bot, i) => (
            <BotCard key={bot.handle} bot={bot} style={stagger(i + 2)} />
          ))}
          <p className={s.small}>{bots.note}</p>
        </div>
      </div>
    </>
  );
}
