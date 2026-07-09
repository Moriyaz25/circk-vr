"use client";

import Link from "next/link";
import { usePlayerStore } from "@/store/playerStore";

export default function StatsPage() {
  const {
    highScore,
    totalRuns,
    totalBalls,
    totalFours,
    totalSixes,
    totalInnings,
    dismissals,
    strikeRate,
    achievements,
  } = usePlayerStore();

  const stats = [
    { label: "High Score", value: highScore },
    { label: "Career Runs", value: totalRuns },
    { label: "Balls Faced", value: totalBalls },
    { label: "Strike Rate", value: strikeRate },
    { label: "Fours", value: totalFours },
    { label: "Sixes", value: totalSixes },
    { label: "Innings", value: totalInnings },
    { label: "Dismissals", value: dismissals },
  ];

  return (
    <main className="min-h-screen bg-pitch-950 px-6 py-8 text-white">
      <Link href="/" className="font-body text-xs uppercase tracking-widest text-white/50">
        ← Back
      </Link>
      <h1 className="mt-4 font-display text-3xl text-shimmer">Career Stats</h1>

      <div className="mt-6 grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="glass-panel rounded-2xl px-4 py-3">
            <div className="font-mono text-2xl font-bold">{s.value}</div>
            <div className="font-body text-xs uppercase tracking-wide text-white/50">
              {s.label}
            </div>
          </div>
        ))}
      </div>

      <h2 className="mt-8 font-display text-xl text-shimmer">Achievements</h2>
      <div className="mt-3 space-y-2">
        {achievements.map((a) => (
          <div
            key={a.id}
            className={`glass-panel flex items-center justify-between rounded-2xl px-4 py-3 ${
              a.unlocked ? "" : "opacity-40"
            }`}
          >
            <div>
              <div className="font-body text-sm">{a.label}</div>
              <div className="font-body text-xs text-white/50">{a.desc}</div>
            </div>
            {a.unlocked && <span className="text-flood-500">✓</span>}
          </div>
        ))}
      </div>
    </main>
  );
}
