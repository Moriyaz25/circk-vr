/**
 * Bowling AI
 * Generates a delivery (line, length, pace, delivery type) and adapts
 * difficulty based on the player's recent timing quality. Tracks a
 * simple player-skill estimate to bias toward the player's weaknesses.
 */

const DIFFICULTY_PROFILES = {
  easy: { pace: [90, 110], reactionWindowMs: 260, variationChance: 0.15 },
  medium: { pace: [110, 130], reactionWindowMs: 200, variationChance: 0.3 },
  hard: { pace: [125, 145], reactionWindowMs: 160, variationChance: 0.45 },
  pro: { pace: [135, 150], reactionWindowMs: 130, variationChance: 0.55 },
  legend: { pace: [140, 155], reactionWindowMs: 105, variationChance: 0.65 },
};

const LINES = ["off", "middle", "leg"];
const LENGTHS = ["yorker", "full", "good", "short", "bouncer"];
const DELIVERY_TYPES = ["pace", "swing-in", "swing-out", "spin", "slower-ball"];

export class BowlingAI {
  constructor(difficulty = "medium") {
    this.difficulty = difficulty;
    this.playerWeaknesses = {}; // line-length key -> miss count
    this.recentQuality = []; // rolling window of shot quality 0-1
  }

  setDifficulty(difficulty) {
    this.difficulty = difficulty;
  }

  recordOutcome({ line, length, quality, wasMiss }) {
    const key = `${line}-${length}`;
    if (wasMiss || quality < 0.3) {
      this.playerWeaknesses[key] = (this.playerWeaknesses[key] || 0) + 1;
    }
    this.recentQuality.push(quality ?? 0);
    if (this.recentQuality.length > 10) this.recentQuality.shift();
  }

  get averageQuality() {
    if (this.recentQuality.length === 0) return 0.5;
    return (
      this.recentQuality.reduce((a, b) => a + b, 0) / this.recentQuality.length
    );
  }

  /** Produces the next delivery, biasing toward exploiting weaknesses. */
  nextDelivery() {
    const profile = DIFFICULTY_PROFILES[this.difficulty] || DIFFICULTY_PROFILES.medium;

    let line = LINES[Math.floor(Math.random() * LINES.length)];
    let length = LENGTHS[Math.floor(Math.random() * LENGTHS.length)];

    // 50% chance to target the player's weakest known combo, if any exist
    const weakKeys = Object.entries(this.playerWeaknesses).sort((a, b) => b[1] - a[1]);
    if (weakKeys.length > 0 && Math.random() < 0.5) {
      const [key] = weakKeys[0];
      const [wLine, wLength] = key.split("-");
      line = wLine;
      length = wLength;
    }

    // If player is doing very well (high avg quality), adapt: increase variation chance
    const adaptiveVariation =
      profile.variationChance + (this.averageQuality > 0.7 ? 0.15 : 0);

    const useVariation = Math.random() < adaptiveVariation;
    const deliveryType = useVariation
      ? DELIVERY_TYPES[Math.floor(Math.random() * DELIVERY_TYPES.length)]
      : "pace";

    const [minPace, maxPace] = profile.pace;
    const paceKph =
      deliveryType === "slower-ball"
        ? minPace - 20
        : Math.round(minPace + Math.random() * (maxPace - minPace));

    return {
      line,
      length,
      deliveryType,
      paceKph,
      reactionWindowMs: profile.reactionWindowMs,
      // swing/spin lateral deviation in meters applied during ball flight
      lateralDeviation:
        deliveryType === "swing-in"
          ? -0.35
          : deliveryType === "swing-out"
          ? 0.35
          : deliveryType === "spin"
          ? (Math.random() - 0.5) * 0.5
          : 0,
    };
  }
}
