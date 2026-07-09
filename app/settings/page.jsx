"use client";

import Link from "next/link";
import { useSettingsStore } from "@/store/settingsStore";
import { useGameStore } from "@/store/gameStore";

function Toggle({ label, value, onChange }) {
  return (
    <div className="glass-panel flex items-center justify-between rounded-2xl px-4 py-3">
      <span className="font-body text-sm">{label}</span>
      <button
        onClick={() => onChange(!value)}
        className={`h-6 w-11 rounded-full transition ${
          value ? "bg-flood-500" : "bg-white/15"
        }`}
      >
        <div
          className={`h-5 w-5 rounded-full bg-white transition ${
            value ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const {
    soundEnabled,
    hapticsEnabled,
    reducedMotion,
    sensitivity,
    controlMode,
    toggleSound,
    toggleHaptics,
    toggleReducedMotion,
    setSensitivity,
    setControlMode,
  } = useSettingsStore();

  const difficulty = useGameStore((s) => s.difficulty);
  const setDifficulty = useGameStore((s) => s.setDifficulty);

  return (
    <main className="min-h-screen bg-pitch-950 px-6 py-8 text-white">
      <Link
        href="/"
        className="font-body text-xs uppercase tracking-widest text-white/50"
      >
        ← Back
      </Link>
      <h1 className="mt-4 font-display text-3xl text-shimmer">Settings</h1>

      <div className="mt-6 space-y-3">
        <Toggle label="Sound" value={soundEnabled} onChange={toggleSound} />
        <Toggle
          label="Haptics"
          value={hapticsEnabled}
          onChange={toggleHaptics}
        />
        <Toggle
          label="Reduced Motion"
          value={reducedMotion}
          onChange={toggleReducedMotion}
        />

        <div className="glass-panel rounded-2xl px-4 py-3">
          <div className="mb-2 flex justify-between font-body text-sm">
            <span>Swing Sensitivity</span>
            <span className="font-mono">{sensitivity.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="2"
            step="0.1"
            value={sensitivity}
            onChange={(e) => setSensitivity(Number(e.target.value))}
            className="w-full accent-flood-500"
          />
        </div>

        <div className="glass-panel rounded-2xl px-4 py-3">
          <div className="mb-2 font-body text-sm">Control Mode</div>
          <div className="flex gap-2">
            {["gyro", "desktop", "mouse"].map((mode) => (
              <button
                key={mode}
                onClick={() => setControlMode(mode)}
                className={`flex-1 rounded-xl py-2 text-xs uppercase tracking-wide ${
                  controlMode === mode
                    ? "bg-flood-500 text-black"
                    : "bg-white/10"
                }`}
              >
                {mode === "gyro"
                  ? "Gyro"
                  : mode === "desktop"
                    ? "Keyboard"
                    : "Mouse"}
              </button>
            ))}
          </div>
          {controlMode === "desktop" && (
            <div className="mt-3 rounded-xl bg-white/5 px-3 py-2 font-body text-[11px] text-white/60">
              Space swings. A/D aim. W lofts. S defends. Shift adds power.
            </div>
          )}
        </div>

        <div className="glass-panel rounded-2xl px-4 py-3">
          <div className="mb-2 font-body text-sm">Difficulty</div>
          <div className="grid grid-cols-3 gap-2">
            {["easy", "medium", "hard", "pro", "legend"].map((d) => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={`rounded-xl py-2 text-xs uppercase tracking-wide ${
                  difficulty === d ? "bg-flood-500 text-black" : "bg-white/10"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
