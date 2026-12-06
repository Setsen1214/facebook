import { pitchCopy } from "@/lib/i18n/mn/pitch";
import { pitchLawsCopy } from "@/lib/i18n/mn/pitch-laws";
import { stagger } from "./nav";
import l from "./laws.module.css";
import s from "./pitch.module.css";

const c = pitchLawsCopy.sources;

export function SourcesSlide() {
  return (
    <>
      <h2 className={`${s.h2} ${s.reveal}`} style={stagger(0)}>{c.heading}</h2>
      <p className={`${s.small} ${s.reveal}`} style={stagger(1)}>{c.note}</p>
      <ol className={`${l.sources} ${s.reveal}`} style={stagger(2)}>
        {c.links.map((link) => (
          <li key={link.url}>
            <a href={link.url} target="_blank" rel="noopener noreferrer">
              {link.label}
            </a>
          </li>
        ))}
      </ol>
      <p className={`${s.small} ${l.disclaimer}`}>{pitchCopy.disclaimer}</p>
    </>
  );
}
