import { useId } from "react";

type ShapeDef = {
  /** Outline of the stone in a 100 × 100 box */
  path: string;
  /** Point the inner facets are scaled around (the visual middle of the stone) */
  center: [number, number];
  /** Step cuts (emerald, asscher) show nested outlines instead of brilliant facets */
  step?: boolean;
};

const SHAPES: Record<string, ShapeDef> = {
  round: { path: "M50 10 A40 40 0 1 1 49.99 10 Z", center: [50, 50] },
  oval: { path: "M50 8 A30 42 0 1 1 49.99 8 Z", center: [50, 50] },
  princess: { path: "M16 16 H84 V84 H16 Z", center: [50, 50] },
  cushion: { path: "M30 14 H70 Q86 14 86 30 V70 Q86 86 70 86 H30 Q14 86 14 70 V30 Q14 14 30 14 Z", center: [50, 50] },
  emerald: { path: "M34 10 H66 L76 20 V80 L66 90 H34 L24 80 V20 Z", center: [50, 50], step: true },
  asscher: { path: "M32 14 H68 L86 32 V68 L68 86 H32 L14 68 V32 Z", center: [50, 50], step: true },
  radiant: { path: "M32 10 H68 L78 20 V80 L68 90 H32 L22 80 V20 Z", center: [50, 50] },
  pear: { path: "M50 8 C62 26 80 46 80 64 A30 30 0 0 1 20 64 C20 46 38 26 50 8 Z", center: [50, 60] },
  marquise: { path: "M50 6 C74 26 74 74 50 94 C26 74 26 26 50 6 Z", center: [50, 50] },
  heart: {
    path: "M50 86 C30 70 12 56 12 36 C12 22 22 14 33 14 C41 14 47 19 50 26 C53 19 59 14 67 14 C78 14 88 22 88 36 C88 56 70 70 50 86 Z",
    center: [50, 46],
  },
};

const RAYS = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8);

/** True when there is a drawing for this shape name (otherwise a round stone is drawn). */
export const hasDiamondShapeDrawing = (shape: string) => shape.trim().toLowerCase() in SHAPES;

/** A line drawing of a cut diamond, e.g. Round, Oval, Princess. Unknown shapes are drawn as round. */
export function DiamondShapeIcon({ shape, size = 64, className }: { shape: string; size?: number; className?: string }) {
  const def = SHAPES[shape.trim().toLowerCase()] ?? SHAPES.round;
  const id = useId().replace(/:/g, "");
  const [cx, cy] = def.center;
  const scaled = (factor: number) => `translate(${cx} ${cy}) scale(${factor}) translate(${-cx} ${-cy})`;

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#F1ECE4" />
          <stop offset="100%" stopColor="#DCD3C5" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <path d={def.path} />
        </clipPath>
      </defs>

      <path d={def.path} fill={`url(#${id}-fill)`} />
      <g clipPath={`url(#${id}-clip)`} stroke="#8C8174" strokeWidth="0.8" fill="none">
        {def.step ? (
          <>
            <path d={def.path} transform={scaled(0.78)} opacity="0.7" />
            <path d={def.path} transform={scaled(0.56)} opacity="0.7" />
          </>
        ) : (
          RAYS.map((angle) => (
            <line key={angle} x1={cx} y1={cy} x2={cx + Math.cos(angle) * 70} y2={cy + Math.sin(angle) * 70} opacity="0.45" />
          ))
        )}
      </g>
      {/* The flat top ("table") of the stone */}
      <path d={def.path} transform={scaled(def.step ? 0.34 : 0.48)} fill="#FFFFFF" stroke="#8C8174" strokeWidth="1" />
      <path d={def.path} fill="none" stroke="#5E554B" strokeWidth="1.6" />
    </svg>
  );
}
