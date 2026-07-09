import { create } from "zustand";

/**
 * Core game state machine.
 * phases: idle -> run-up -> delivery -> swing-window -> impact/miss -> result -> reset
 */
export const useGameStore = create((set, get) => ({
  phase: "idle",
  difficulty: "medium",
  over: 0,
  ballInOver: 0,
  runs: 0,
  wickets: 0,
  target: null,
  lastShot: null,
  history: [],
  cameraMode: "broadcast",

  setDifficulty: (difficulty) => set({ difficulty }),
  setCameraMode: (cameraMode) => set({ cameraMode }),

  setPhase: (phase) => set({ phase }),

  startDelivery: () => set({ phase: "run-up" }),

  registerBallReleased: () => set({ phase: "swing-window" }),

  registerOutcome: (outcome) => {
    const state = get();
    const isOut = outcome.type === "wicket";
    const runsScored = outcome.runs ?? 0;
    const nextBallInOver = state.ballInOver + 1;
    const overComplete = nextBallInOver >= 6;

    set({
      phase: "result",
      lastShot: outcome,
      runs: state.runs + runsScored,
      wickets: state.wickets + (isOut ? 1 : 0),
      ballInOver: overComplete ? 0 : nextBallInOver,
      over: overComplete ? state.over + 1 : state.over,
      history: [...state.history, outcome].slice(-50),
    });
  },

  resetForNextDelivery: () => set({ phase: "idle", lastShot: null }),

  resetMatch: () =>
    set({
      phase: "idle",
      over: 0,
      ballInOver: 0,
      runs: 0,
      wickets: 0,
      lastShot: null,
      history: [],
    }),
}));
