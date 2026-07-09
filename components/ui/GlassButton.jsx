"use client";

import { motion } from "framer-motion";
import Link from "next/link";

export function GlassButton({ href, onClick, children, variant = "default" }) {
  const base =
    "glass-panel flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 font-display text-base tracking-wide transition active:scale-95";
  const styles =
    variant === "primary"
      ? `${base} bg-flood-500 text-black border-flood-500`
      : base;

  const content = (
    <motion.div
      whileTap={{ scale: 0.96 }}
      className={styles}
    >
      {children}
    </motion.div>
  );

  if (href) {
    return (
      <Link href={href} className="block">
        {content}
      </Link>
    );
  }

  return (
    <button onClick={onClick} className="block w-full">
      {content}
    </button>
  );
}
