import type { NormalizedLandmark } from '@mediapipe/tasks-vision';

/**
 * MediaPipe Pose landmark indices.
 * "Left" and "right" are from the player's point of view.
 * https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker
 */
export const LM = {
  NOSE: 0,
  L_SHOULDER: 11,
  R_SHOULDER: 12,
  L_ELBOW: 13,
  R_ELBOW: 14,
  L_WRIST: 15,
  R_WRIST: 16,
  L_HIP: 23,
  R_HIP: 24,
  L_KNEE: 25,
  R_KNEE: 26,
  L_ANKLE: 27,
  R_ANKLE: 28,
} as const;

const UPPER_BODY = [
  LM.NOSE,
  LM.L_SHOULDER,
  LM.R_SHOULDER,
  LM.L_ELBOW,
  LM.R_ELBOW,
  LM.L_WRIST,
  LM.R_WRIST,
];
const HIPS = [LM.L_HIP, LM.R_HIP];
const LEGS = [LM.L_HIP, LM.R_HIP, LM.L_KNEE, LM.R_KNEE, LM.L_ANKLE, LM.R_ANKLE];

export type PoseId =
  | 'rightHandUp'
  | 'leftHandUp'
  | 'bothHandsUp'
  | 'tPose'
  | 'leanLeft'
  | 'leanRight'
  | 'handsOnHead'
  | 'handsOnHips'
  | 'squat'
  | 'kneeUp';

type Point = { x: number; y: number };

/**
 * Helper passed to every check. Coordinates are rescaled so that one unit is
 * the same physical length on both axes, and `sw` (shoulder width) is used as
 * the body-size unit, so checks work at any distance from the camera.
 */
interface Body {
  p: (i: number) => Point;
  sw: number;
}

export interface PoseCommand {
  id: PoseId;
  emoji: string;
  /** Landmarks that must be visible for the check to make sense. */
  needs: number[];
  check: (b: Body) => boolean;
}

const above = (a: Point, b: Point, margin = 0) => a.y < b.y - margin;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export const COMMANDS: PoseCommand[] = [
  {
    id: 'rightHandUp',
    emoji: '🙋',
    needs: UPPER_BODY,
    check: ({ p, sw }) =>
      above(p(LM.R_WRIST), p(LM.NOSE), 0.2 * sw) && !above(p(LM.L_WRIST), p(LM.L_SHOULDER)),
  },
  {
    id: 'leftHandUp',
    emoji: '🙋',
    needs: UPPER_BODY,
    check: ({ p, sw }) =>
      above(p(LM.L_WRIST), p(LM.NOSE), 0.2 * sw) && !above(p(LM.R_WRIST), p(LM.R_SHOULDER)),
  },
  {
    id: 'bothHandsUp',
    emoji: '🙌',
    needs: UPPER_BODY,
    check: ({ p, sw }) =>
      above(p(LM.L_WRIST), p(LM.NOSE), 0.5 * sw) && above(p(LM.R_WRIST), p(LM.NOSE), 0.5 * sw),
  },
  {
    id: 'tPose',
    emoji: '✈️',
    needs: UPPER_BODY,
    check: ({ p, sw }) => {
      const ls = p(LM.L_SHOULDER);
      const rs = p(LM.R_SHOULDER);
      const lw = p(LM.L_WRIST);
      const rw = p(LM.R_WRIST);
      // The camera image is not mirrored: the player's left is at larger x.
      return (
        Math.abs(lw.y - ls.y) < 0.45 * sw &&
        Math.abs(rw.y - rs.y) < 0.45 * sw &&
        lw.x > ls.x + 0.9 * sw &&
        rw.x < rs.x - 0.9 * sw
      );
    },
  },
  {
    id: 'leanLeft',
    emoji: '↖️',
    needs: [LM.L_SHOULDER, LM.R_SHOULDER],
    // Leaning to the left drops the left shoulder below the right one.
    check: ({ p, sw }) => p(LM.L_SHOULDER).y - p(LM.R_SHOULDER).y > 0.25 * sw,
  },
  {
    id: 'leanRight',
    emoji: '↗️',
    needs: [LM.L_SHOULDER, LM.R_SHOULDER],
    check: ({ p, sw }) => p(LM.R_SHOULDER).y - p(LM.L_SHOULDER).y > 0.25 * sw,
  },
  {
    id: 'handsOnHead',
    emoji: '🤯',
    needs: UPPER_BODY,
    check: ({ p, sw }) => {
      const nose = p(LM.NOSE);
      const onHead = (w: Point) =>
        w.y < nose.y + 0.2 * sw && w.y > nose.y - 1.0 * sw && Math.abs(w.x - nose.x) < 0.8 * sw;
      const elbowsOut =
        p(LM.L_ELBOW).x > p(LM.L_SHOULDER).x && p(LM.R_ELBOW).x < p(LM.R_SHOULDER).x;
      return onHead(p(LM.L_WRIST)) && onHead(p(LM.R_WRIST)) && elbowsOut;
    },
  },
  {
    id: 'handsOnHips',
    emoji: '🦸',
    needs: [...UPPER_BODY, ...HIPS],
    check: ({ p, sw }) =>
      dist(p(LM.L_WRIST), p(LM.L_HIP)) < 0.55 * sw &&
      dist(p(LM.R_WRIST), p(LM.R_HIP)) < 0.55 * sw &&
      p(LM.L_ELBOW).x > p(LM.L_SHOULDER).x + 0.2 * sw &&
      p(LM.R_ELBOW).x < p(LM.R_SHOULDER).x - 0.2 * sw,
  },
  {
    id: 'squat',
    emoji: '🏋️',
    needs: LEGS,
    check: ({ p }) => {
      // Seen from the front, a squat makes the thighs look short compared to
      // the shins.
      const thigh = (p(LM.L_KNEE).y - p(LM.L_HIP).y + p(LM.R_KNEE).y - p(LM.R_HIP).y) / 2;
      const shin = (p(LM.L_ANKLE).y - p(LM.L_KNEE).y + p(LM.R_ANKLE).y - p(LM.R_KNEE).y) / 2;
      return shin > 0 && thigh < 0.45 * shin;
    },
  },
  {
    id: 'kneeUp',
    emoji: '🦵',
    needs: [...HIPS, LM.L_KNEE, LM.R_KNEE],
    check: ({ p, sw }) =>
      p(LM.L_KNEE).y - p(LM.L_HIP).y < 0.35 * sw || p(LM.R_KNEE).y - p(LM.R_HIP).y < 0.35 * sw,
  },
];

export type CheckResult = 'match' | 'no-match' | 'not-visible';

/**
 * Checks one pose against a set of landmarks.
 * @param aspect video width / height, to turn normalized x and y into the
 *   same units.
 */
export function checkPose(
  command: PoseCommand,
  landmarks: NormalizedLandmark[] | undefined,
  aspect: number,
): CheckResult {
  if (!landmarks || landmarks.length < 33) return 'not-visible';

  const visible = command.needs.every((i) => (landmarks[i].visibility ?? 1) > 0.5);
  if (!visible) return 'not-visible';

  const p = (i: number): Point => ({
    x: landmarks[i].x * aspect,
    y: landmarks[i].y,
  });
  const sw = dist(p(LM.L_SHOULDER), p(LM.R_SHOULDER));
  if (sw < 0.02) return 'not-visible';

  return command.check({ p, sw }) ? 'match' : 'no-match';
}

export function pickNext(previous: PoseId | null): PoseCommand {
  const pool = COMMANDS.filter((c) => c.id !== previous);
  return pool[Math.floor(Math.random() * pool.length)];
}
