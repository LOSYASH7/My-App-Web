import type { PoseId } from './poses';

/**
 * Stick-figure diagrams for every pose, drawn like the figures in an old camera manual.
 * Coordinates are in a 100×100 box. The figure faces the player like a mirror,
 * so the player's right hand is on the right side of the picture.
 */
type Point = [number, number];
interface Figure {
  head: Point;
  lines: Point[][];
}

const LEGS: Point[][] = [
  [
    [50, 58],
    [44, 74],
    [42, 92],
  ],
  [
    [50, 58],
    [56, 74],
    [58, 92],
  ],
];
const TORSO: Point[] = [
  [50, 28],
  [50, 58],
];
const SHOULDERS: Point[] = [
  [40, 31],
  [60, 31],
];
const L_ARM_DOWN: Point[] = [
  [40, 31],
  [36, 45],
  [35, 58],
];
const R_ARM_DOWN: Point[] = [
  [60, 31],
  [64, 45],
  [65, 58],
];
const L_ARM_UP: Point[] = [
  [40, 31],
  [36, 17],
  [35, 4],
];
const R_ARM_UP: Point[] = [
  [60, 31],
  [64, 17],
  [65, 4],
];

const FIGURES: Record<PoseId, Figure> = {
  rightHandUp: { head: [50, 18], lines: [TORSO, SHOULDERS, L_ARM_DOWN, R_ARM_UP, ...LEGS] },
  leftHandUp: { head: [50, 18], lines: [TORSO, SHOULDERS, L_ARM_UP, R_ARM_DOWN, ...LEGS] },
  bothHandsUp: { head: [50, 18], lines: [TORSO, SHOULDERS, L_ARM_UP, R_ARM_UP, ...LEGS] },
  tPose: {
    head: [50, 18],
    lines: [
      TORSO,
      [
        [8, 31],
        [24, 31],
        [40, 31],
        [60, 31],
        [76, 31],
        [92, 31],
      ],
      ...LEGS,
    ],
  },
  leanLeft: {
    head: [34, 21],
    lines: [
      [
        [38, 30],
        [50, 58],
      ],
      [
        [29, 36],
        [48, 28],
      ],
      [
        [29, 36],
        [30, 50],
        [33, 62],
      ],
      [
        [48, 28],
        [56, 40],
        [60, 52],
      ],
      ...LEGS,
    ],
  },
  leanRight: {
    head: [66, 21],
    lines: [
      [
        [62, 30],
        [50, 58],
      ],
      [
        [71, 36],
        [52, 28],
      ],
      [
        [71, 36],
        [70, 50],
        [67, 62],
      ],
      [
        [52, 28],
        [44, 40],
        [40, 52],
      ],
      ...LEGS,
    ],
  },
  handsOnHead: {
    head: [50, 18],
    lines: [
      TORSO,
      SHOULDERS,
      [
        [40, 31],
        [28, 20],
        [43, 10],
      ],
      [
        [60, 31],
        [72, 20],
        [57, 10],
      ],
      ...LEGS,
    ],
  },
  handsOnHips: {
    head: [50, 18],
    lines: [
      TORSO,
      SHOULDERS,
      [
        [40, 31],
        [28, 44],
        [44, 56],
      ],
      [
        [60, 31],
        [72, 44],
        [56, 56],
      ],
      ...LEGS,
    ],
  },
  squat: {
    head: [50, 30],
    lines: [
      [
        [50, 40],
        [50, 66],
      ],
      [
        [40, 43],
        [60, 43],
      ],
      [
        [40, 43],
        [28, 46],
        [16, 46],
      ],
      [
        [60, 43],
        [72, 46],
        [84, 46],
      ],
      [
        [50, 66],
        [34, 72],
        [38, 92],
      ],
      [
        [50, 66],
        [66, 72],
        [62, 92],
      ],
    ],
  },
  kneeUp: {
    head: [50, 18],
    lines: [
      TORSO,
      SHOULDERS,
      L_ARM_DOWN,
      R_ARM_DOWN,
      [
        [50, 58],
        [46, 75],
        [45, 92],
      ],
      [
        [50, 58],
        [66, 60],
        [64, 78],
      ],
    ],
  },
};

const IDLE: Figure = {
  head: [50, 18],
  lines: [TORSO, SHOULDERS, L_ARM_DOWN, R_ARM_DOWN, ...LEGS],
};

export function Pictogram({ pose, className }: { pose: PoseId | null; className?: string }) {
  const figure = pose ? FIGURES[pose] : IDLE;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <circle cx={figure.head[0]} cy={figure.head[1]} r="7" />
      {figure.lines.map((line, i) => (
        <polyline key={i} points={line.map((p) => p.join(',')).join(' ')} />
      ))}
    </svg>
  );
}
