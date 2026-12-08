import { pitchCopy } from "@/lib/i18n/copy/pitch";
import { stagger } from "./nav";
import s from "./pitch.module.css";
import t from "./slides.module.css";
import { Wings } from "./Wings";

const c = pitchCopy.title;

export function TitleSlide() {
  return (
    <div className={t.titleWrap}>
      <p className={`${t.eyebrow} ${s.reveal}`} style={stagger(0)}>{c.eyebrow}</p>
      <div className={t.wordmarkWrap}>
        <Wings />
        <h1 className={`${t.wordmark} ${s.reveal}`} style={stagger(1)}>{c.wordmark}</h1>
      </div>
      <p className={`${t.tagline} ${s.reveal}`} style={stagger(2)}>{c.tagline}</p>
      <p className={`${t.mn} ${s.reveal}`} style={stagger(3)} lang="mn">{c.mn}</p>
      <p className={`${s.lead} ${t.centred} ${s.reveal}`} style={stagger(4)}>{c.lead}</p>
    </div>
  );
}
