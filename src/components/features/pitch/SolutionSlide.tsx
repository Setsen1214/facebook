import { pitchCopy } from "@/lib/i18n/copy/pitch";
import { stagger } from "./nav";
import s from "./pitch.module.css";
import t from "./slides.module.css";

const c = pitchCopy.solution;
const POS = [t.m0, t.m1, t.m2, t.m3, t.m4];
// Wire ends in a 300x300 box: the centre of each module's grid cell.
const ENDS: [number, number][] = [[50, 50], [250, 50], [50, 150], [250, 150], [150, 250]];

export function SolutionSlide() {
  return (
    <>
      <h2 className={`${s.h2} ${s.reveal}`} style={stagger(0)}>{c.heading}</h2>
      <div className={t.hub}>
        <svg className={t.wires} viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">
          {ENDS.map(([x, y], i) => (
            <line key={i} x1={150} y1={150} x2={x} y2={y} pathLength={1} style={stagger(i)} />
          ))}
        </svg>
        <div className={`${t.core} ${s.reveal}`} style={stagger(1)}>
          <strong>{c.core}</strong>
          <span>{c.coreNote}</span>
        </div>
        {c.modules.map((m, i) => (
          <div key={m.name} className={`${t.module} ${POS[i] ?? ""} ${s.reveal}`} style={stagger(i + 3)}>
            <h3>
              {m.name}
              <span lang="mn">{m.mn}</span>
            </h3>
            <p>{m.body}</p>
          </div>
        ))}
      </div>
    </>
  );
}
