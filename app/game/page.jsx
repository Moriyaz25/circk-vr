"use client";

import { useEffect } from "react";
import { GameCanvas } from "@/components/game/GameCanvas";
import { HUD } from "@/components/game/HUD";
import { startAmbient, stopAmbient } from "@/lib/soundManager";
import { useSettingsStore } from "@/store/settingsStore";

export default function GamePage() {
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);

  useEffect(() => {
    startAmbient(soundEnabled);
    return () => stopAmbient();
  }, [soundEnabled]);

  return (
    <main className="relative h-screen w-full overflow-hidden bg-pitch-950">
      <GameCanvas />
      <HUD />
    </main>
  );
}
