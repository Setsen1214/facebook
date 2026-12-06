import { pitchCopy } from "@/lib/i18n/mn/pitch";
import { Guilloche } from "./Guilloche";
import { stagger } from "./nav";
import s from "./pitch.module.css";
import t from "./slides.module.css";

const c = pitchCopy.title;

export function TitleSlide() {
  return (
    <div className={t.titleWrap}>
      <div>
        <h1 className={`${t.wordmark} ${s.reveal}`} style={stagger(0)}>
          {c.wordmark}
          <span className={t.stamp} aria-hidden="true">
            {c.stamp}
            <small>{c.stampSub}</small>
          </span>
        </h1>
        <p className={`${t.tagline} ${s.reveal}`} style={stagger(2)}>{c.tagline}</p>
        <p className={`${t.mn} ${s.reveal}`} style={stagger(3)} lang="mn">{c.mn}</p>
        <p className={`${s.lead} ${s.reveal}`} style={stagger(4)}>{c.lead}</p>
      </div>
      <Guilloche label={c.seal} />
    </div>
  );
}
