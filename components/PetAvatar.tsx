// components/PetAvatar.tsx
"use client";

import React, { useMemo } from "react";

export default function PetAvatar({
  imageUrl,
  name,
  xp = 0,
  visits = 0,
  size = 160,
}: {
  imageUrl?: string | null;
  name?: string | null;
  xp?: number;
  visits?: number;
  size?: number;
}) {
  // compute animation intensity based on visits (last week) and xp
  const intensity = useMemo(() => {
    // visits expected per week; map to 0..1
    const v = Math.min(1, visits / 7);
    const xpFactor = Math.min(1, xp / 200); // 200 xp saturates
    return Math.max(v, xpFactor);
  }, [visits, xp]);

  // animation duration shorter with higher intensity (more lively)
  const duration = 3 - intensity * 2.2; // from ~3s to ~0.8s
  const scale = 1 + intensity * 0.08; // slight scale up when active

  const wrapperStyle: React.CSSProperties = {
    width: size,
    height: size,
    borderRadius: size * 0.18,
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 6px 20px rgba(2,6,23,0.12)",
    background: "rgba(255,255,255,0.03)",
    transform: `scale(${scale})`,
    animation: `pet-bob ${duration}s ease-in-out infinite`,
  };

  const imgStyle: React.CSSProperties = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
  };

  return (
    <>
      <div style={wrapperStyle} title={name ?? "Питомец"}>
        {imageUrl ? <img src={imageUrl} alt={name ?? "pet"} style={imgStyle} /> : <div style={{ color: "rgba(255,255,255,0.7)" }}>{name ?? "Питомец"}</div>}
      </div>

      <style jsx>{`
        @keyframes pet-bob {
          0% { transform: translateY(0) scale(${scale}); }
          50% { transform: translateY(${6 * intensity}px) scale(${scale}); }
          100% { transform: translateY(0) scale(${scale}); }
        }
      `}</style>
    </>
  );
}
