import { stagger } from "./nav";
import t from "./slides.module.css";

// Security-print rosette: rings of a sine-modulated circle, each drawn in with a stroke
// animation. Pure geometry, decorative only.
const C = 100;

function ring(radius: number, amp: number, lobes: number, phase: number): string {
  const steps = 360;
  const pts: string[] = [];
  for (let k = 0; k <= steps; k++) {
    const a = (k / steps) * Math.PI * 2;
    const r = radius + amp * Math.sin(lobes * a + phase);
    pts.push(`${(C + r * Math.cos(a)).toFixed(2)},${(C + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
}

const RINGS = [
  ...Array.from({ length: 6 }, (_, i) => ring(78, 12, 18, (i * Math.PI) / 9)),
  ...Array.from({ length: 5 }, (_, i) => ring(52, 9, 12, (i * Math.PI) / 7.5)),
  ...Array.from({ length: 3 }, (_, i) => ring(30, 5, 8, (i * Math.PI) / 6)),
];

export function Guilloche({ label }: { label: string }) {
  return (
    <svg className={t.guilloche} viewBox="0 0 200 200" aria-hidden="true">
      {RINGS.map((d, i) => (
        <path key={i} d={d} pathLength={1} style={stagger(i)} />
      ))}
      <text x={C} y={C + 5} className={t.seal}>
        {label}
      </text>
    </svg>
  );
}
