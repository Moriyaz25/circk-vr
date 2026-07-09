import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_MATCH_SETTINGS, INTERNATIONAL_TEAMS } from "@/lib/teams";

const homeTeam = INTERNATIONAL_TEAMS[0];
const awayTeam = INTERNATIONAL_TEAMS[1];

export const useMatchStore = create(
  persist(
    (set) => ({
      playerName: "Player 1",
      opponentName: "Player 2",
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
      homeLineup: homeTeam.players,
      awayLineup: awayTeam.players,
      settings: DEFAULT_MATCH_SETTINGS,
      roomCode: null,

      setPlayerName: (playerName) => set({ playerName }),
      setOpponentName: (opponentName) => set({ opponentName }),
      setHomeTeam: (team) =>
        set({ homeTeamId: team.id, homeLineup: team.players }),
      setAwayTeam: (team) =>
        set({ awayTeamId: team.id, awayLineup: team.players }),
      setHomeLineup: (homeLineup) => set({ homeLineup }),
      setAwayLineup: (awayLineup) => set({ awayLineup }),
      setSettings: (settings) =>
        set((state) => ({ settings: { ...state.settings, ...settings } })),
      setRoomCode: (roomCode) => set({ roomCode }),
      applyRoomState: (room) => {
        const players = room?.players || [];
        const host = players[0];
        const guest = players[1];
        set({
          roomCode: room?.roomCode || null,
          playerName: host?.name || "Player 1",
          opponentName: guest?.name || "Player 2",
          homeTeamId: host?.teamId || homeTeam.id,
          awayTeamId: guest?.teamId || awayTeam.id,
          homeLineup: host?.lineup || homeTeam.players,
          awayLineup: guest?.lineup || awayTeam.players,
          settings: { ...DEFAULT_MATCH_SETTINGS, ...(room?.settings || {}) },
        });
      },
    }),
    { name: "crease-match-setup" },
  ),
);
