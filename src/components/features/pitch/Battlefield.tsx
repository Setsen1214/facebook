import type { CSSProperties } from "react";
import b from "./battle.module.css";

export type Side = "heaven" | "hell" | "clash";

type Props = { side: Side };

// Deterministic particle layout (no Math.random, so server and client render the same).
function particles(count: number, seed: number): CSSProperties[] {
  return Array.from({ length: count }, (_, i) => {
    const n = (i * 37 + seed * 11) % 100;
    return {
      "--x": `${(n * 1.013 + i * 3.7) % 100}%`,
      "--d": `${7 + ((i * 13 + seed) % 9)}s`,
      "--delay": `-${(i * 1.7) % 9}s`,
      "--drift": `${((i * 29) % 60) - 30}px`,
    } as CSSProperties;
  });
}

const EMBERS = particles(26, 3);
const MOTES = particles(18, 7);

/** Shared backdrop behind every slide: the sky of heaven, the fire of hell, the steppe between. */
export function Battlefield({ side }: Props) {
  return (
    <div className={b.field} data-side={side} aria-hidden="true">
      <div className={b.sky} />
      <div className={b.rays} />
      <div className={b.fire} />
      <div className={b.motes}>
        {MOTES.map((style, i) => (
          <span key={i} style={style} />
        ))}
      </div>
      <div className={b.embers}>
        {EMBERS.map((style, i) => (
          <span key={i} style={style} />
        ))}
      </div>
      <svg className={b.steppe} viewBox="0 0 1200 300" preserveAspectRatio="none">
        <path className={b.far} d="M0 170 L90 120 L170 150 L260 90 L340 135 L430 80 L520 140 L610 100 L700 150 L790 95 L880 130 L960 85 L1050 140 L1130 110 L1200 140 V300 H0Z" />
        <path className={b.near} d="M0 230 Q150 190 300 215 T600 210 T900 220 T1200 200 V300 H0Z" />
        <g className={b.ger} transform="translate(860 196)">
          <path d="M0 22 L0 8 Q18 -6 36 8 L36 22Z" />
          <rect className={b.gerLight} x="15" y="12" width="6" height="10" />
        </g>
        <g className={b.ger} transform="translate(910 204) scale(0.7)">
          <path d="M0 22 L0 8 Q18 -6 36 8 L36 22Z" />
        </g>
      </svg>
    </div>
  );
}
