"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { requestMotionPermission } from "@/hooks/useDeviceMotion";
import { unlockAudio } from "@/lib/soundManager";
import { useSettingsStore } from "@/store/settingsStore";

export function PermissionScreen() {
  const router = useRouter();
  const [status, setStatus] = useState("idle"); // idle | requesting | denied
  const setControlMode = useSettingsStore((s) => s.setControlMode);

  async function handleAllow() {
    setStatus("requesting");
    await unlockAudio();
    const result = await requestMotionPermission();
    const granted =
      result.orientation === "granted" && result.motion === "granted";

    if (granted) {
      setControlMode("gyro");
      router.push("/game");
    } else {
      setStatus("denied");
    }
  }

  function handleUseMouseInstead() {
    unlockAudio();
    setControlMode("mouse");
    router.push("/game");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-pitch-950 px-6 text-center">
      <motion.div
        animate={{ rotate: [-18, 18, -18] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        className="mb-8 flex h-28 w-16 items-center justify-center rounded-3xl border-2 border-flood-500/60 bg-glass shadow-[0_0_40px_rgba(255,216,115,0.15)]"
      >
        <div className="h-2 w-2 rounded-full bg-flood-500" />
      </motion.div>

      <h1 className="font-display text-3xl text-shimmer">Swing to Play</h1>
      <p className="mt-3 max-w-xs font-body text-sm text-white/70">
        Crease uses your phone&apos;s gyroscope so your real swing becomes the
        bat&apos;s swing. Allow motion access to step up to the crease.
      </p>

      <button
        onClick={handleAllow}
        disabled={status === "requesting"}
        className="mt-8 w-full max-w-xs rounded-full bg-flood-500 py-3 font-display text-lg tracking-wide text-black transition active:scale-95 disabled:opacity-60"
      >
        {status === "requesting" ? "Requesting..." : "Allow Motion Access"}
      </button>

      {status === "denied" && (
        <p className="mt-4 max-w-xs font-body text-xs text-ball-500">
          Motion access was denied. You can still play using touch/mouse swing
          controls.
        </p>
      )}

      <button
        onClick={handleUseMouseInstead}
        className="mt-4 font-body text-xs uppercase tracking-widest text-white/50 underline underline-offset-4"
      >
        Use touch controls instead
      </button>
    </main>
  );
}
