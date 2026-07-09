/**
 * Ball trajectory helpers.
 * Pitch is along the Z axis: bowler at z = -18 (approx), batsman crease at z = 0.
 * X axis: negative = leg-side (for a right-handed batsman), positive = off-side.
 * Y axis: height off the ground.
 */

export const PITCH_LENGTH = 20.12; // meters, real cricket pitch length
export const BOWLER_Z = -PITCH_LENGTH + 1.5;
export const CREASE_Z = 0;
export const STUMPS_Z = 0.3;

const LENGTH_BOUNCE_Z = {
  yorker: -0.3,
  full: -4,
  good: -7.5,
  short: -11,
  bouncer: -13.5,
};

const LINE_X_OFFSET = {
  off: 0.35,
  middle: 0,
  leg: -0.35,
};

/**
 * Computes ball flight duration (bowler release -> crease) from pace (kph).
 */
export function computeFlightDurationMs(paceKph) {
  const speedMs = paceKph / 3.6;
  return (PITCH_LENGTH / speedMs) * 1000;
}

/**
 * Returns the bounce point (world space) for a given line/length.
 */
export function getBouncePoint(line, length) {
  return {
    x: LINE_X_OFFSET[line] ?? 0,
    y: 0.05,
    z: LENGTH_BOUNCE_Z[length] ?? -7.5,
  };
}

/**
 * Returns an approximate ball height at the batsman's crease for a
 * given length category, used for bounce-appropriate shot selection
 * (e.g. bouncers arrive near head height).
 */
export function getArrivalHeight(length) {
  switch (length) {
    case "yorker":
      return 0.05;
    case "full":
      return 0.35;
    case "good":
      return 0.7;
    case "short":
      return 1.1;
    case "bouncer":
      return 1.55;
    default:
      return 0.6;
  }
}

/**
 * Generates a simple quadratic-bezier-like set of keyframes describing
 * the ball's path from release to arrival, including lateral deviation
 * (swing/spin) applied post-bounce for seam/spin deliveries.
 */
export function buildBallPath({ line, length, lateralDeviation = 0 }) {
  const bounce = getBouncePoint(line, length);
  const arrivalHeight = getArrivalHeight(length);
  const lineOffset = LINE_X_OFFSET[line] ?? 0;

  return {
    release: { x: 0, y: 2.1, z: BOWLER_Z },
    bounce,
    arrival: {
      x: lineOffset + lateralDeviation,
      y: arrivalHeight,
      z: CREASE_Z,
    },
  };
}
