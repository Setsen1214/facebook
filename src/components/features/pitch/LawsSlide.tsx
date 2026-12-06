import { pitchCopy } from "@/lib/i18n/mn/pitch";
import { pitchLawsCopy } from "@/lib/i18n/mn/pitch-laws";
import { stagger } from "./nav";
import l from "./laws.module.css";
import s from "./pitch.module.css";

type Props = { kind: "support" | "risk" };

const MARK = { support: "✓", risk: "!" } as const;

/** Ledger of laws: a jade tick for support, a cinnabar mark for risk. */
export function LawsSlide({ kind }: Props) {
  const c = pitchLawsCopy[kind];
  return (
    <>
      <h2 className={`${s.h2} ${l.compact} ${s.reveal}`} style={stagger(0)}>{c.heading}</h2>
      <p className={`${s.lead} ${l.compactLead} ${s.reveal}`} style={stagger(1)}>{c.lead}</p>
      <ul className={`${l.ledger} ${kind === "support" ? l.supports : l.risks}`}>
        {c.items.map((item, i) => (
          <li key={item.law + item.year} className={`${l.entry} ${s.reveal}`} style={stagger(i + 2)}>
            <span className={l.mark} aria-hidden="true">{MARK[kind]}</span>
            <h3 className={l.law}>
              {item.law}
              <span className={l.year}>{item.year}</span>
            </h3>
            <p className={l.provision}>{item.provision}</p>
            <p className={l.effect}>
              <b>{c.effectLabel}</b> {item.effect}
            </p>
          </li>
        ))}
      </ul>
      <p className={`${s.small} ${l.disclaimer}`}>{pitchCopy.disclaimer}</p>
    </>
  );
}
