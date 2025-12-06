// components/OverlayEffects.tsx
"use client";

import React, { useMemo } from "react";

type Props = {
  mood?: string | null;      // "calm" | "happy" | "playful" | "sleepy" | "rain" ...
  xp?: number;
  streak?: number;
  // optional override (force specific effect)
  forceEffect?: "rain" | "hearts" | "confetti" | "glow" | null;
};

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function OverlayEffects({ mood, xp = 0, streak = 0, forceEffect = null }: Props) {
  const reduced = prefersReducedMotion();

  // decide effect automatically when not forced
  const effect = useMemo(() => {
    if (forceEffect) return forceEffect;

    // priority-based simple heuristic:
    // very low xp -> rain (neglect)
    if (typeof xp === "number" && xp < 10) return "rain";
    // big streak or high xp -> glow/confetti
    if (streak >= 7 || xp >= 300) return "confetti";
    if (streak >= 3 || xp >= 100) return "glow";
    // mood mapping
    if (mood === "calm") return "rain"; // calm could be ambiguous — change as you like
    if (mood === "happy") return "hearts";
    if (mood === "playful") return "confetti";
    if (mood === "sleepy") return "rain";
    return null;
  }, [mood, xp, streak, forceEffect]);

  // particle counts tuned for perf (reduced motion => fewer/none)
  const counts = useMemo(() => {
    if (reduced) return { rain: 8, hearts: 6, confetti: 12 };
    return { rain: 22, hearts: 18, confetti: 28 };
  }, [reduced]);

  return (
    <div className="overlay-effects" aria-hidden style={{ pointerEvents: "none" }}>
      {/* Glow */}
      {effect === "glow" && (
        <div className="oe-glow" />
      )}

      {/* Rain */}
      {effect === "rain" && (
        <div className="oe-rain">
          {Array.from({ length: counts.rain }).map((_, i) => (
            <span key={i} className="oe-drop" style={{ left: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 0.8}s`, opacity: 0.6 }} />
          ))}
        </div>
      )}

      {/* Hearts */}
      {effect === "hearts" && (
        <div className="oe-hearts">
          {Array.from({ length: counts.hearts }).map((_, i) => (
            <span key={i} className="oe-heart" style={{ left: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 1.2}s` }}>
              ❤️
            </span>
          ))}
        </div>
      )}

      {/* Confetti */}
      {effect === "confetti" && (
        <div className="oe-confetti">
          {Array.from({ length: counts.confetti }).map((_, i) => {
            const size = 6 + Math.round(Math.random() * 10);
            const bg = ["#ff7ab6", "#ffd166", "#7ef0a4", "#8ec5ff", "#d6a8ff"][Math.floor(Math.random() * 5)];
            const left = `${Math.random() * 100}%`;
            const delay = `${Math.random() * 1.4}s`;
            const rotate = `${Math.random() * 360}deg`;
            return (
              <i
                key={i}
                className="oe-confetti-piece"
                style={{
                  left, width: size, height: size * 1.4,
                  background: bg, transform: `rotate(${rotate})`,
                  animationDelay: delay,
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
