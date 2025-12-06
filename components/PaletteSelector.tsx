// components/PaletteSelector.tsx
"use client";

import React, { useEffect, useState } from "react";
import { loadState, saveState } from "../lib/localStore";

export type Palette = {
  id: string;
  name: string;
  css: string;
  isDark?: boolean;
};

const STORAGE_KEY = "menuBackgroundPalette";

const DEFAULT_PALETTES: Palette[] = [
  { id: "p1", name: "Морская синь", css: "linear-gradient(135deg,#6EE7B7 0%,#3B82F6 100%)", isDark: false },
  { id: "p2", name: "Рассвет", css: "linear-gradient(135deg,#FFDEE9 0%,#B5FFFC 100%)", isDark: false },
  { id: "p3", name: "Лайм (дуолинго)", css: "linear-gradient(135deg,#D1FAE5 0%,#84CC16 100%)", isDark: false },
  { id: "p4", name: "Сумерки", css: "linear-gradient(135deg,#C7B8FF 0%,#7C3AED 100%)", isDark: false },
  { id: "p5", name: "Нейтральный", css: "#F3F4F6", isDark: false },
  { id: "p6", name: "Тёплый", css: "linear-gradient(135deg,#FDE68A 0%,#FB923C 100%)", isDark: false },
  // --- Тёмная тема (обязательно)
  { id: "p_dark", name: "Тёмная тема", css: "linear-gradient(180deg,#0f172a 0%,#020617 100%)", isDark: true },
];

export default function PaletteSelector({ onChange }: { onChange?: (p: Palette) => void }) {
  const [palettes] = useState<Palette[]>(DEFAULT_PALETTES);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const saved = (await loadState<Palette | string>(STORAGE_KEY)) ?? null;
        if (!saved) return;
        if (typeof saved === "string") {
          setSelected(saved);
          const p = palettes.find((x) => x.id === saved);
          if (p && onChange) onChange(p);
        } else {
          setSelected((saved as Palette).id);
          if (onChange) onChange(saved as Palette);
        }
      } catch (err) {
        console.warn("Palette read error", err);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function applyPalette(p: Palette) {
    setSelected(p.id);
    try {
      await saveState(STORAGE_KEY, p);
    } catch (err) {
      console.warn("Palette save error", err);
    }
    if (onChange) onChange(p);
  }

  return (
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 12 }}>
      {palettes.map((p) => (
        <button
          key={p.id}
          onClick={() => applyPalette(p)}
          aria-pressed={selected === p.id}
          style={{
            width: 140,
            height: 80,
            borderRadius: 12,
            border: selected === p.id ? "3px solid rgba(255,255,255,0.9)" : "1px solid rgba(0,0,0,0.08)",
            boxShadow: selected === p.id ? "0 8px 24px rgba(0,0,0,0.18)" : "none",
            background: p.css,
            cursor: "pointer",
            display: "flex",
            alignItems: "flex-end",
            padding: 10,
            color: p.isDark ? "#fff" : "#111827",
            fontWeight: 700,
            transition: "transform .12s ease",
            boxSizing: "border-box",
          }}
        >
          <span
            style={{
              fontSize: 13,
              background: p.isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.85)",
              padding: "4px 8px",
              borderRadius: 8,
              color: p.isDark ? "#fff" : "#111827",
            }}
          >
            {p.name}
          </span>
        </button>
      ))}
    </div>
  );
}
