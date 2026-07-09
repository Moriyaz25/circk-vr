"use client";

import { motion } from "framer-motion";
import { GlassButton } from "@/components/ui/GlassButton";

export function HomeMenu() {
  return (
    <div className="pointer-events-auto absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 px-6 pb-10">
      <motion.h1
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="font-display text-5xl text-shimmer"
      >
        CREASE
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="mb-2 font-body text-xs uppercase tracking-[0.3em] text-white/50"
      >
        Your phone is the bat
      </motion.p>

      <div className="w-full max-w-xs space-y-3">
        <GlassButton href="/permission" variant="primary">
          Play
        </GlassButton>
        <GlassButton href="/multiplayer">Multiplayer</GlassButton>
        <div className="grid grid-cols-3 gap-3">
          <GlassButton href="/settings">Settings</GlassButton>
          <GlassButton href="/leaderboard">Ranks</GlassButton>
          <GlassButton href="/stats">Stats</GlassButton>
        </div>
      </div>
    </div>
  );
}
