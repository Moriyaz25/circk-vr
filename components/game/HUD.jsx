"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useGameStore } from "@/store/gameStore";
import { useMatchStore } from "@/store/matchStore";
import { useSettingsStore } from "@/store/settingsStore";
import { getTeamById } from "@/lib/teams";

const CAMERA_MODES = ["broadcast", "bat", "helmet", "follow"];

export function HUD() {
  const runs = useGameStore((s) => s.runs);
  const wickets = useGameStore((s) => s.wickets);
  const over = useGameStore((s) => s.over);
  const ballInOver = useGameStore((s) => s.ballInOver);
  const lastShot = useGameStore((s) => s.lastShot);
  const phase = useGameStore((s) => s.phase);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const setCameraMode = useGameStore((s) => s.setCameraMode);
  const controlMode = useSettingsStore((s) => s.controlMode);
  const setControlMode = useSettingsStore((s) => s.setControlMode);
  const homeTeamId = useMatchStore((s) => s.homeTeamId);
  const awayTeamId = useMatchStore((s) => s.awayTeamId);
  const settings = useMatchStore((s) => s.settings);
  const homeTeam = getTeamById(homeTeamId);
  const awayTeam = getTeamById(awayTeamId);

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4">
      {/* Scoreboard */}
      <div className="pointer-events-auto flex items-start justify-between">
        <div className="glass-panel rounded-2xl px-4 py-2">
          <div className="flex items-center gap-3">
            <div>
              <div className="font-body text-[10px] uppercase tracking-widest text-white/45">
                {homeTeam.shortName} vs {awayTeam.shortName}
              </div>
              <div className="font-mono text-2xl font-bold tabular-nums">
                {runs}
                <span className="text-base text-white/60">/{wickets}</span>
              </div>
            </div>
            <div className="hidden font-body text-[10px] uppercase tracking-widest text-white/45 sm:block">
              {settings.overs} ov
              <br />
              {settings.stadium}
            </div>
          </div>
          <div className="font-mono text-xs text-white/60">
            Ov {over}.{ballInOver}
          </div>
        </div>

        <div className="glass-panel flex gap-1 rounded-full p-1">
          {CAMERA_MODES.map((mode) => (
            <button
              key={mode}
              onClick={() => setCameraMode(mode)}
              className={`rounded-full px-2.5 py-1 text-[10px] uppercase tracking-wide transition ${
                cameraMode === mode
                  ? "bg-flood-500 text-black"
                  : "text-white/70"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Phase indicator */}
      <div className="flex justify-center">
        <AnimatePresence mode="wait">
          {phase === "swing-window" && (
            <motion.div
              key="swing"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="glass-panel rounded-full px-5 py-2 font-display text-lg tracking-wide text-shimmer"
            >
              BALL RELEASED - SWING NOW
            </motion.div>
          )}
          {phase === "run-up" && (
            <motion.div
              key="run-up"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="glass-panel rounded-full px-5 py-2 font-display text-base tracking-wide text-flood-400"
            >
              BOWLER RUN-UP
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="pointer-events-auto absolute bottom-4 left-4 w-[min(360px,calc(100vw-2rem))] rounded-2xl bg-black/45 px-3 py-3 font-body text-white/75 backdrop-blur">
        <div className="mb-2 flex items-center justify-between gap-3">
          <div>
            <div className="font-display text-sm text-flood-400">
              Desktop Controls
            </div>
            <div className="text-[10px] uppercase tracking-widest text-white/45">
              Space/Enter also works
            </div>
          </div>
          {controlMode !== "desktop" && (
            <button
              onClick={() => setControlMode("desktop")}
              className="rounded-lg bg-flood-500 px-3 py-1.5 font-display text-xs text-black"
            >
              Enable
            </button>
          )}
        </div>
        <div className="grid grid-cols-5 gap-2">
          <ControlButton
            label="Off"
            detail={{ direction: -1 }}
            onActivate={() => setControlMode("desktop")}
          />
          <ControlButton
            label="Leg"
            detail={{ direction: 1 }}
            onActivate={() => setControlMode("desktop")}
          />
          <ControlButton
            label="Loft"
            detail={{ loft: -1 }}
            onActivate={() => setControlMode("desktop")}
          />
          <ControlButton
            label="Block"
            detail={{ loft: 1, power: 0.75 }}
            onActivate={() => setControlMode("desktop")}
          />
          <ControlButton
            label="Hit"
            primary
            detail={{ swinging: true, direction: 1, power: 1.25 }}
            onActivate={() => setControlMode("desktop")}
          />
        </div>
      </div>

      {/* Outcome banner */}
      <div className="flex justify-center pb-6">
        <AnimatePresence>
          {lastShot && phase === "result" && (
            <motion.div
              key={lastShot.shot + lastShot.runs}
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="glass-panel rounded-2xl px-6 py-3 text-center"
            >
              <div className="font-display text-3xl text-shimmer">
                {formatOutcome(lastShot)}
              </div>
              <div className="font-body text-xs uppercase tracking-widest text-white/60">
                {formatShotName(lastShot.shot)} - {lastShot.timing}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function formatOutcome(shot) {
  if (shot.type === "wicket") return "OUT!";
  if (shot.type === "miss") return "MISS";
  if (shot.isSix) return "SIX!";
  if (shot.isBoundary) return "FOUR!";
  return `${shot.runs} run${shot.runs === 1 ? "" : "s"}`;
}

function ControlButton({ label, detail, primary = false, onActivate }) {
  const send = (active) => {
    if (active) onActivate?.();
    window.dispatchEvent(
      new CustomEvent("crease-desktop-control", {
        detail: active
          ? { power: 1, durationMs: 180, ...detail }
          : { power: 1, durationMs: 0 },
      }),
    );
  };

  return (
    <button
      onPointerDown={() => send(true)}
      onPointerUp={() => send(false)}
      onPointerLeave={() => send(false)}
      className={`rounded-xl px-2 py-2.5 font-display text-xs transition active:scale-95 ${
        primary ? "bg-flood-500 text-black" : "bg-white/10 text-white"
      }`}
    >
      {label}
    </button>
  );
}

function formatShotName(shot) {
  return shot.replace(/-/g, " ");
}
