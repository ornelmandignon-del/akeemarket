"use client";

import type { ReactNode } from "react";

/**
 * CSS-based entrance animation (no JS needed to become visible).
 * CSS animations also finish when the browser pauses JS timers.
 */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <div className={className} style={{ animation: "fade-up .55s cubic-bezier(.22,1,.36,1) both", animationDelay: `${delay}s` }}>
      {children}
    </div>
  );
}
