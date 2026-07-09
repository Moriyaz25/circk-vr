"use client";

const PATTERNS = {
  edge: [20],
  perfectHit: [30, 20, 60],
  boundary: [15, 15, 15, 15, 40],
  six: [20, 20, 20, 20, 20, 80],
  wicket: [80, 30, 80],
  miss: [10],
};

export function vibrate(patternName, { enabled = true } = {}) {
  if (!enabled) return;
  if (typeof window === "undefined" || !("vibrate" in navigator)) return;
  const pattern = PATTERNS[patternName] || [10];
  try {
    navigator.vibrate(pattern);
  } catch (err) {
    console.debug("[haptics] vibrate failed", err);
  }
}
