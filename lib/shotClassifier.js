/**
 * classifyShot
 * Given the swing profile at the moment the ball reaches the bat's
 * z-plane, and the timing offset (ms) between "ideal contact moment"
 * and "actual swing peak moment", produce a shot classification.
 *
 * timingOffsetMs > 0  => swing peaked late (ball already passed) -> late shot / miss
 * timingOffsetMs < 0  => swing peaked early -> early shot / miss
 * contactOffset: horizontal distance (m) between bat sweet spot and ball at contact z-plane.
 *   0 = center (sweet spot), positive = toward edge (off-side edge), negative = leg-side edge
 */

const PERFECT_WINDOW_MS = 45;
const GOOD_WINDOW_MS = 110;
const MISS_WINDOW_MS = 220;

const SWEET_SPOT_RADIUS = 0.045; // meters
const EDGE_RADIUS = 0.09; // beyond this = missed entirely

export function classifyShot({
  timingOffsetMs,
  contactOffset,
  swingSpeed,
  swingAngle,
  swingDirection,
  ballLine, // "off" | "middle" | "leg"
  ballLength, // "yorker" | "full" | "good" | "short" | "bouncer"
}) {
  const absTiming = Math.abs(timingOffsetMs);
  const absContact = Math.abs(contactOffset);

  if (absTiming > MISS_WINDOW_MS || absContact > EDGE_RADIUS) {
    return {
      type: "miss",
      shot: "swing-and-miss",
      runs: 0,
      timing: timingOffsetMs > 0 ? "late" : "early",
      quality: 0,
    };
  }

  const isEdge = absContact > SWEET_SPOT_RADIUS && absContact <= EDGE_RADIUS;
  const timingQuality = 1 - Math.min(absTiming / GOOD_WINDOW_MS, 1);
  const contactQuality = 1 - Math.min(absContact / EDGE_RADIUS, 1);
  const quality = Math.max(0, timingQuality * 0.6 + contactQuality * 0.4);

  if (isEdge) {
    const edgeType = contactOffset > 0 ? "outside-edge" : "inside-edge";
    const caught = Math.random() < 0.55; // edges are risky
    return {
      type: caught ? "wicket" : "runs",
      shot: edgeType,
      runs: caught ? 0 : Math.random() < 0.3 ? 1 : 0,
      timing: absTiming < GOOD_WINDOW_MS ? "fair" : timingOffsetMs > 0 ? "late" : "early",
      quality: quality * 0.4,
      dismissal: caught ? "caught-behind" : null,
    };
  }

  // Determine shot name from swing angle + ball length/line + direction
  const shotName = pickShotName({ swingAngle, swingDirection, ballLength, ballLine });

  // Determine elevation / power from swing speed and vertical angle
  const isLofted = swingAngle < -20 || ballLength === "short" || ballLength === "bouncer";
  const power = Math.min(1, swingSpeed / 9);

  let runs = 0;
  let boundary = false;
  let six = false;

  if (absTiming <= PERFECT_WINDOW_MS && contactQuality > 0.75) {
    // Perfectly middled
    if (isLofted && power > 0.65) {
      six = Math.random() < 0.6;
      runs = six ? 6 : 4;
      boundary = !six;
    } else if (power > 0.5) {
      boundary = Math.random() < 0.55;
      runs = boundary ? 4 : [1, 2, 3][Math.floor(Math.random() * 3)];
    } else {
      runs = [0, 1, 1, 2][Math.floor(Math.random() * 4)];
    }
  } else {
    // Good-but-not-perfect timing
    if (power > 0.7 && quality > 0.55) {
      boundary = Math.random() < 0.35;
      runs = boundary ? 4 : [1, 1, 2][Math.floor(Math.random() * 3)];
    } else {
      runs = quality > 0.3 ? [0, 1, 1][Math.floor(Math.random() * 3)] : 0;
    }
  }

  // Risky lofted shots can still be caught
  let dismissal = null;
  let type = "runs";
  if (isLofted && !six && power > 0.55 && Math.random() < 0.18) {
    type = "wicket";
    dismissal = "caught";
    runs = 0;
  }

  return {
    type,
    shot: shotName,
    runs,
    isBoundary: boundary,
    isSix: six,
    timing:
      absTiming <= PERFECT_WINDOW_MS
        ? "perfect"
        : timingOffsetMs > 0
        ? "late"
        : "early",
    quality,
    dismissal,
  };
}

function pickShotName({ swingAngle, swingDirection, ballLength, ballLine }) {
  if (ballLength === "yorker") return "defensive-block";
  if (ballLength === "bouncer" || ballLength === "short") {
    return swingAngle < -25 ? "pull-shot" : "hook-shot";
  }
  if (ballLine === "off") {
    return swingDirection === "off-side" ? "cover-drive" : "flick-shot";
  }
  if (ballLine === "leg") {
    return swingDirection === "leg-side" ? "flick-shot" : "sweep-shot";
  }
  // middle stump
  if (ballLength === "full") return "straight-drive";
  return "defensive-block";
}
