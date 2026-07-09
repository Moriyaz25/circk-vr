/**
 * SwingTracker
 * Consumes a rolling buffer of device motion samples and derives the
 * physical quantities that drive the bat: angular velocity, swing
 * speed (m/s equivalent), swing plane angle, and discrete phase
 * detection (backlift -> forward swing -> follow-through).
 *
 * The device coordinate frame (beta = front/back tilt, gamma =
 * left/right tilt, alpha = compass heading) is mapped onto bat swing
 * axes. gamma drives the horizontal swing arc (most cricket shots),
 * beta drives lofted/defensive vertical angle.
 */

const BUFFER_SIZE = 10; // ~160ms of samples at 60hz sampling
const BACKLIFT_THRESHOLD = 22; // deg/s, enough to know the phone is preparing
const FORWARD_SWING_THRESHOLD = 105; // deg/s, tuned for one-hand phone swings
const FOLLOW_THROUGH_THRESHOLD = 42;
const SWING_SPEED_SCALE = 0.05; // tuning constant: rotation-rate -> m/s equivalent

export class SwingTracker {
  constructor({ sensitivity = 1.0 } = {}) {
    this.sensitivity = sensitivity;
    this.buffer = [];
    this.phase = "ready"; // ready -> backlift -> forward-swing -> follow-through
    this.phaseChangedAt = performance.now();
    this.peakSpeed = 0;
    this.peakGamma = 0;
    this.peakAt = 0;
    this.lastSwingAt = 0;
    this.smoothedRate = 0;
  }

  setSensitivity(sensitivity) {
    this.sensitivity = sensitivity;
  }

  reset() {
    this.buffer = [];
    this.phase = "ready";
    this.phaseChangedAt = performance.now();
    this.peakSpeed = 0;
    this.peakGamma = 0;
    this.peakAt = 0;
    this.lastSwingAt = 0;
    this.smoothedRate = 0;
  }

  /**
   * Call every frame with the latest live motion reading.
   * Returns the current instantaneous swing metrics.
   */
  ingest(sample) {
    this.buffer.push(sample);
    if (this.buffer.length > BUFFER_SIZE) this.buffer.shift();

    const gammaRate = clamp(
      sample.rotationRateGamma * this.sensitivity,
      -520,
      520,
    );
    const betaRate = clamp(
      sample.rotationRateBeta * this.sensitivity,
      -420,
      420,
    );
    const accelStrike = Math.max(0, Math.abs(sample.accelZ || 0) - 3) * 10;
    const rawCombinedRate = Math.hypot(gammaRate, betaRate);
    const combinedRate = Math.max(rawCombinedRate, accelStrike);
    this.smoothedRate = this.smoothedRate * 0.55 + combinedRate * 0.45;

    const swingSpeed = this.smoothedRate * SWING_SPEED_SCALE; // approx m/s
    const swingDirection = gammaRate >= 0 ? "leg-side" : "off-side";
    const swingAngle = Math.atan2(betaRate, gammaRate) * (180 / Math.PI);

    this._updatePhase(this.smoothedRate);

    if (swingSpeed > this.peakSpeed) {
      this.peakSpeed = swingSpeed;
      this.peakGamma = gammaRate;
      this.peakAt = performance.now();
    }

    return {
      phase: this.phase,
      swingSpeed,
      swingDirection,
      swingAngle,
      rotationRate: this.smoothedRate,
      accel: {
        x: sample.accelX,
        y: sample.accelY,
        z: sample.accelZ,
      },
    };
  }

  _updatePhase(combinedRate) {
    const now = performance.now();
    switch (this.phase) {
      case "ready":
        if (combinedRate > BACKLIFT_THRESHOLD) {
          this.phase = "backlift";
          this.phaseChangedAt = now;
        }
        break;
      case "backlift":
        if (combinedRate > FORWARD_SWING_THRESHOLD) {
          this.phase = "forward-swing";
          this.phaseChangedAt = now;
          this.lastSwingAt = now;
        } else if (now - this.phaseChangedAt > 1500) {
          // backlift held too long without a swing, reset
          this.phase = "ready";
        }
        break;
      case "forward-swing":
        this.lastSwingAt = now;
        if (combinedRate < FOLLOW_THROUGH_THRESHOLD) {
          this.phase = "follow-through";
          this.phaseChangedAt = now;
        }
        break;
      case "follow-through":
        if (combinedRate > FORWARD_SWING_THRESHOLD) {
          this.phase = "forward-swing";
          this.phaseChangedAt = now;
          this.lastSwingAt = now;
        } else if (now - this.phaseChangedAt > 520) {
          this.phase = "ready";
          this.peakSpeed = 0;
          this.peakGamma = 0;
          this.peakAt = 0;
        }
        break;
      default:
        this.phase = "ready";
    }
  }

  /** Snapshot of the swing at its peak, used for impact resolution. */
  getPeakProfile() {
    return {
      peakSpeed: this.peakSpeed,
      peakGamma: this.peakGamma,
      peakAt: this.peakAt,
      lastSwingAt: this.lastSwingAt,
      phase: this.phase,
    };
  }

  isSwinging() {
    return this.phase === "forward-swing" || this.phase === "follow-through";
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value || 0));
}
