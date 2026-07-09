import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useSettingsStore = create(
  persist(
    (set) => ({
      soundEnabled: true,
      hapticsEnabled: true,
      reducedMotion: false,
      theme: "dark",
      sensitivity: 1.0, // gyroscope swing sensitivity multiplier
      controlMode: "gyro", // "gyro" | "desktop" | "mouse"

      toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
      toggleHaptics: () => set((s) => ({ hapticsEnabled: !s.hapticsEnabled })),
      toggleReducedMotion: () =>
        set((s) => ({ reducedMotion: !s.reducedMotion })),
      setTheme: (theme) => set({ theme }),
      setSensitivity: (sensitivity) => set({ sensitivity }),
      setControlMode: (controlMode) => set({ controlMode }),
    }),
    { name: "crease-settings" },
  ),
);
