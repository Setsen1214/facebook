import { pitchCopy } from "@/lib/i18n/copy/pitch";
import { pitchDramasCopy } from "@/lib/i18n/copy/pitch-dramas";
import { pitchLawsCopy } from "@/lib/i18n/copy/pitch-laws";
import { stagger } from "./nav";
import l from "./laws.module.css";
import s from "./pitch.module.css";

const c = pitchLawsCopy.sources;

export function SourcesSlide() {
  const links = [...pitchDramasCopy.sources, ...c.links];
  return (
    <>
      <h2 className={`${s.h2} ${s.reveal}`} style={stagger(0)}>{c.heading}</h2>
      <p className={`${s.small} ${s.reveal}`} style={stagger(1)}>{c.note}</p>
      <ol className={`${l.sources} ${s.reveal}`} style={stagger(2)}>
        {links.map((link) => (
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
