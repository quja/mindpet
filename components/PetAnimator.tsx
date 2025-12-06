// components/PetAnimator.tsx
"use client";

import React, { useEffect, useRef } from "react";

type PetShape = {
  name?: string;
  species?: string;
  imageUrl?: string | null;
  color?: string;
};

type Stats = {
  xp?: number; // total XP
  dailyStreak?: number; // current streak in days
  mood?: "terrible" | "sad" | "neutral" | "good" | "great" | string;
  lastActiveDays?: number; // days since last visit
};

export default function PetAnimator({
  pet,
  stats = {},
  size = 180,
  alt = "pet"
}: {
  pet?: PetShape | null;
  stats?: Stats;
  size?: number;
  alt?: string;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const animRefs = useRef<Animation[]>([]);

  // Decide animation parameters from stats (simple rules — tweak freely)
  function computeParams(s: Stats) {
    const xp = s.xp ?? 0;
    const streak = s.dailyStreak ?? 0;
    const mood = (s.mood ?? "neutral").toString();

    // base amplitude (px) and duration (ms)
    // more xp/streak -> larger, quicker bob (more lively)
    const baseAmp = 6 + Math.min(24, Math.floor(xp / 10)); // 6..30 px
    const streakBonus = Math.min(16, streak * 2); // up to +16px
    const amp = baseAmp + streakBonus;

    // speed: good mood & streak -> faster (smaller duration)
    let duration = 2800;
    if (streak >= 7) duration = 1600;
    else if (streak >= 3) duration = 2200;
    if (mood === "terrible" || mood === "sad") duration = Math.max(duration, 3600);

    // bounce chance / intensity
    const bounce = streak >= 3 ? Math.min(18, 6 + streak * 2) : 0; // px
    const glow = streak >= 7;
    const sleepy = (s.lastActiveDays ?? 0) > 3 || mood === "terrible";

    return { amp, duration, bounce, glow, sleepy, mood, streak, xp };
  }

  // Create/stop animations
  useEffect(() => {
    const el = imgRef.current;
    const wrapper = wrapperRef.current;
    if (!el || !wrapper) return;

    // stop previous
    animRefs.current.forEach((a) => {
      try { a.cancel(); } catch {}
    });
    animRefs.current = [];
    wrapper.classList.remove("pet-glow", "pet-sleepy");

    const params = computeParams(stats);

    // Helper to use Web Animations API with fallback
    const supportsWAAPI = typeof el.animate === "function";

    // 1) base bob (smooth up/down + tiny tilt)
    const bobKeyframes = [
      { transform: "translateY(0px) rotate(0deg)" },
      { transform: `translateY(-${Math.round(params.amp)}px) rotate(-0.6deg)` },
      { transform: "translateY(0px) rotate(0deg)" }
    ];
    const bobTiming: KeyframeAnimationOptions = {
      duration: params.duration,
      iterations: Infinity,
      easing: "cubic-bezier(.22,.9,.3,1)"
    };

    if (supportsWAAPI) {
      const bobAnim = el.animate(bobKeyframes, bobTiming);
      animRefs.current.push(bobAnim);
    } else {
      // fallback: add CSS class that uses keyframes
      el.classList.add("pet-bob-fallback");
      // set CSS variables for amplitude and duration
      el.style.setProperty("--pet-bob-amp", `${params.amp}px`);
      el.style.setProperty("--pet-bob-dur", `${params.duration}ms`);
    }

    // 2) occasional bounce when high streak (one quick upward jump repeated slowly)
    if (params.bounce > 0) {
      const bounceKeyframes = [
        { transform: "translateY(0) scale(1)" },
        { transform: `translateY(-${Math.round(params.bounce)}px) scale(1.04)` },
        { transform: "translateY(0) scale(1)" }
      ];
      const bounceTiming: KeyframeAnimationOptions = {
        duration: 700,
        iterations: Infinity,
        easing: "cubic-bezier(.2,.8,.25,1)",
        playbackRate: 1
      };
      if (supportsWAAPI) {
        const bounceAnim = el.animate(bounceKeyframes, { ...bounceTiming, delay: 1200 });
        // but slow it down so that it doesn't conflict with bob — we'll set composite
        try { (bounceAnim as any).playbackRate = 0.55; } catch {}
        animRefs.current.push(bounceAnim);
      } else {
        // add a small class
        el.classList.add("pet-bounce-fallback");
      }
    }

    // 3) glow for high streak (CSS class that applies box-shadow / filter)
    if (params.glow) {
      wrapper.classList.add("pet-glow");
    }

    // 4) sleepy (sink + reduce opacity)
    if (params.sleepy) {
      wrapper.classList.add("pet-sleepy");
      if (supportsWAAPI) {
        const sleepAnim = el.animate(
          [
            { transform: "translateY(0) scale(1)", opacity: 1 },
            { transform: "translateY(6px) scale(0.98)", opacity: 0.7 }
          ],
          { duration: 4000, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }
        );
        animRefs.current.push(sleepAnim);
      }
    }

    // 5) mood-based micro-effects: sad -> slow sway; great -> tiny sparkle (CSS)
    if (params.mood === "terrible" || params.mood === "sad") {
      // slow down bob a bit and add tilt
      if (supportsWAAPI) {
        // we can adjust playbackRate of bob if available
        try {
          animRefs.current[0] && (animRefs.current[0].playbackRate = 0.7);
        } catch {}
      } else {
        el.classList.add("pet-sad-fallback");
      }
    } else if (params.mood === "great" || params.mood === "good") {
      wrapper.classList.add("pet-happy-spark");
    }

    // Clean up on unmount / re-run
    return () => {
      animRefs.current.forEach((a) => { try { a.cancel(); } catch {} });
      animRefs.current = [];
      el.classList.remove("pet-bob-fallback", "pet-bounce-fallback", "pet-sad-fallback");
      wrapper.classList.remove("pet-glow", "pet-sleepy", "pet-happy-spark");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats?.xp, stats?.dailyStreak, stats?.mood, stats?.lastActiveDays, pet?.imageUrl]);

  // Render image (or color box if no image)
  const name = pet?.name ?? pet?.species ?? "Питомец";

  return (
    <div
      ref={wrapperRef}
      style={{
        width: size,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8
      }}
      aria-label={`${name} animation wrapper`}
    >
      <div
        style={{
          width: size,
          height: size,
          borderRadius: 16,
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: pet?.color ?? "var(--pet-bg, #f3f4f6)",
          transition: "box-shadow 320ms ease, filter 320ms ease"
        }}
      >
        {pet?.imageUrl ? (
          <img
            ref={imgRef}
            src={pet.imageUrl}
            alt={alt}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            draggable={false}
          />
        ) : (
          <div
            ref={imgRef as any}
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#374151",
              fontWeight: 700
            }}
          >
            {name}
          </div>
        )}
      </div>

      <div style={{ textAlign: "center", color: "var(--mindpet-text-color, #071026)", fontWeight: 700 }}>
        {name}
      </div>
    </div>
  );
}
