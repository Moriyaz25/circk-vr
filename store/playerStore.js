import { create } from "zustand";
import { persist } from "zustand/middleware";

const initialAchievements = [
  { id: "first-boundary", label: "First Boundary", desc: "Hit your first four.", unlocked: false },
  { id: "first-six", label: "Into the Stands", desc: "Hit your first six.", unlocked: false },
  { id: "half-century", label: "Half Century", desc: "Score 50 runs in a single innings.", unlocked: false },
  { id: "century", label: "Century", desc: "Score 100 runs in a single innings.", unlocked: false },
  { id: "perfect-timing", label: "Middled It", desc: "Land a perfect-timing shot.", unlocked: false },
  { id: "survive-legend", label: "Legend Survivor", desc: "Face 6 balls on Legend difficulty without getting out.", unlocked: false },
];

export const usePlayerStore = create(
  persist(
    (set, get) => ({
      highScore: 0,
      totalRuns: 0,
      totalBalls: 0,
      totalFours: 0,
      totalSixes: 0,
      totalInnings: 0,
      dismissals: 0,
      achievements: initialAchievements,
      leaderboard: [], // local leaderboard: { name, score, date }
      lastRewardClaim: null,

      get strikeRate() {
        const { totalRuns, totalBalls } = get();
        return totalBalls === 0 ? 0 : Number(((totalRuns / totalBalls) * 100).toFixed(1));
      },

      recordDelivery: ({ runs, isBoundary, isSix, isWicket }) =>
        set((s) => ({
          totalRuns: s.totalRuns + runs,
          totalBalls: s.totalBalls + 1,
          totalFours: s.totalFours + (isBoundary ? 1 : 0),
          totalSixes: s.totalSixes + (isSix ? 1 : 0),
          dismissals: s.dismissals + (isWicket ? 1 : 0),
        })),

      finishInnings: (finalScore, playerName = "You") =>
        set((s) => {
          const leaderboard = [...s.leaderboard, { name: playerName, score: finalScore, date: Date.now() }]
            .sort((a, b) => b.score - a.score)
            .slice(0, 20);
          return {
            totalInnings: s.totalInnings + 1,
            highScore: Math.max(s.highScore, finalScore),
            leaderboard,
          };
        }),

      unlockAchievement: (id) =>
        set((s) => ({
          achievements: s.achievements.map((a) =>
            a.id === id ? { ...a, unlocked: true } : a
          ),
        })),

      claimDailyReward: () => set({ lastRewardClaim: Date.now() }),

      canClaimDailyReward: () => {
        const last = get().lastRewardClaim;
        if (!last) return true;
        const hours = (Date.now() - last) / (1000 * 60 * 60);
        return hours >= 20;
      },
    }),
    { name: "crease-player-stats" }
  )
);
