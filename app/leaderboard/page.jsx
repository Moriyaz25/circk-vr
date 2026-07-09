"use client";

import Link from "next/link";
import { usePlayerStore } from "@/store/playerStore";

export default function LeaderboardPage() {
  const leaderboard = usePlayerStore((s) => s.leaderboard);

  return (
    <main className="min-h-screen bg-pitch-950 px-6 py-8 text-white">
      <Link href="/" className="font-body text-xs uppercase tracking-widest text-white/50">
        ← Back
      </Link>
      <h1 className="mt-4 font-display text-3xl text-shimmer">Leaderboard</h1>
      <p className="mt-1 font-body text-xs text-white/50">
        Local scores on this device. Connect a multiplayer server for global ranks.
      </p>

      <div className="mt-6 space-y-2">
        {leaderboard.length === 0 && (
          <div className="glass-panel rounded-2xl px-4 py-6 text-center font-body text-sm text-white/60">
            No innings played yet. Get out there and bat.
          </div>
        )}
        {leaderboard.map((entry, i) => (
          <div
            key={`${entry.date}-${i}`}
            className="glass-panel flex items-center justify-between rounded-2xl px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <span className="font-mono text-sm text-white/50">#{i + 1}</span>
              <span className="font-body text-sm">{entry.name}</span>
            </div>
            <span className="font-mono text-lg font-bold">{entry.score}</span>
          </div>
        ))}
      </div>
    </main>
  );
}
