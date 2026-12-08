import w from "./figures.module.css";

// One feathered wing, drawn as layered feather rows; mirrored for the right side.
const ROWS = [
  "M100 60 C70 30 30 20 0 30 C25 45 45 60 60 80Z",
  "M100 75 C65 55 25 55 4 70 C30 80 50 92 66 104Z",
  "M100 90 C70 80 35 88 14 108 C40 112 60 118 74 126Z",
  "M100 104 C76 102 50 116 34 140 C56 138 72 140 84 146Z",
];

function Wing({ side }: { side: "left" | "right" }) {
  return (
    <svg className={`${w.wing} ${side === "left" ? w.wingL : w.wingR}`} viewBox="0 0 100 150">
      <g transform={side === "right" ? "translate(100 0) scale(-1 1)" : undefined}>
        {ROWS.map((d, i) => (
          <path key={i} d={d} style={{ opacity: 1 - i * 0.12 }} />
        ))}
      </g>
    </svg>
  );
}

/** A pair of golden wings with a halo, placed behind a figure. Decorative only. */
export function Wings() {
  return (
    <div className={w.wings} aria-hidden="true">
      <Wing side="left" />
      <span className={w.halo} />
      <Wing side="right" />
    </div>
  );
}
