// components/PaletteSelector.tsx
"use client";

import React, { useEffect, useState } from "react";

/**
 * PaletteSelector — набор квадратов-палитр без названий.
 * При выборе: сохраняет mindpet_theme и menuBackgroundPalette в localStorage,
 * диспатчит событие "mindpet:theme", и немедленно применяет CSS-переменные,
 * чтобы фон/текст в шапке менялись без перезагрузки.
 *
 * Размеры слегка увеличены (36px) — не слишком большие, но заметные.
 */

export type Palette = {
  id: string;
  css: string; // background (gradient or color)
  textDark?: boolean; // whether text should be dark on this background
};

const PALETTES: Palette[] = [
  { id: "duo", css: "linear-gradient(135deg,#d7ffd9,#b6f6d0)", textDark: true },
  { id: "sea", css: "linear-gradient(135deg,#6EE7B7 0%,#3B82F6 100%)", textDark: true },
  { id: "dawn", css: "linear-gradient(135deg,#ffd89b,#ffb4a2)", textDark: true },
  { id: "twilight", css: "linear-gradient(135deg,#c3cfe2,#c2e9fb)", textDark: true },
  { id: "neutral", css: "#ffffff", textDark: true },
  { id: "warm", css: "linear-gradient(135deg,#ffd6a5,#ffb4a2)", textDark: true },
  { id: "dark", css: "#071026", textDark: false },
];

function applyThemeNow(id: string) {
  try {
    const themes: Record<string, { bg: string; textDark: boolean }> = {
      duo: { bg: "linear-gradient(135deg,#d7ffd9,#b6f6d0)", textDark: true },
      sea: { bg: "linear-gradient(135deg,#6EE7B7 0%,#3B82F6 100%)", textDark: true },
      dawn: { bg: "linear-gradient(135deg,#ffd89b,#ffb4a2)", textDark: true },
      twilight: { bg: "linear-gradient(135deg,#c3cfe2,#c2e9fb)", textDark: true },
      neutral: { bg: "#ffffff", textDark: true },
      warm: { bg: "linear-gradient(135deg,#ffd6a5,#ffb4a2)", textDark: true },
      dark: { bg: "#071026", textDark: false },
    };
    const t = themes[id] || themes["dark"];
    document.documentElement.style.setProperty("--app-bg", t.bg);
    document.documentElement.style.setProperty("--app-text-color", t.textDark ? "#071026" : "#ffffff");
    // Also set body background to avoid flash during navigation
    try {
      document.body.style.background = t.bg;
    } catch {}
  } catch (e) {
    // ignore
  }
}

export default function PaletteSelector({ size = 36 }: { size?: number }) {
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    try {
      // priority: mindpet_theme (id) then menuBackgroundPalette (id)
      const themeId = localStorage.getItem("mindpet_theme");
      const paletteId = localStorage.getItem("menuBackgroundPalette");
      if (themeId) {
        setSelected(themeId);
        applyThemeNow(themeId);
        return;
      }
      if (paletteId) {
        setSelected(paletteId);
        applyThemeNow(paletteId);
        return;
      }
      // fallback: 'dark'
      setSelected("dark");
      applyThemeNow("dark");
    } catch (e) {
      setSelected("dark");
    }
  }, []);

  async function applyPalette(p: Palette) {
    try {
      setSelected(p.id);
      // save both keys for compatibility
      localStorage.setItem("menuBackgroundPalette", p.id);
      localStorage.setItem("mindpet_theme", p.id);
      // dispatch event to notify other components (ThemeClient, header etc.)
      try {
        window.dispatchEvent(new CustomEvent("mindpet:theme", { detail: p.id }));
      } catch {}
      // immediate visual update
      applyThemeNow(p.id);
    } catch (e) {
      console.warn("applyPalette error", e);
    }
  }

  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      {PALETTES.map((p) => (
        <button
          key={p.id}
          onClick={() => applyPalette(p)}
          aria-pressed={selected === p.id}
          title={p.id}
          style={{
            width: size,
            height: size,
            minWidth: size,
            minHeight: size,
            padding: 0,
            borderRadius: 8,
            border: selected === p.id ? "3px solid rgba(255,255,255,0.95)" : "1px solid rgba(0,0,0,0.08)",
            boxShadow: selected === p.id ? "0 6px 18px rgba(0,0,0,0.18)" : "none",
            background: p.css,
            cursor: "pointer",
            transition: "transform .12s ease, box-shadow .12s ease",
            display: "inline-block",
          }}
        />
      ))}
    </div>
  );
}
