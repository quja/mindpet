// components/ThemeClient.tsx
"use client";

import { useEffect } from "react";

const THEMES = [
  { id: "duo", label: "Лайм", bg: "linear-gradient(135deg,#d7ffd9,#b6f6d0)", textDark: true },
  { id: "sea", label: "Морская", bg: "linear-gradient(135deg,#a8edea,#fed6e3)", textDark: true },
  { id: "dawn", label: "Рассвет", bg: "linear-gradient(135deg,#ffd89b,#ffb4a2)", textDark: true },
  { id: "twilight", label: "Сумерки", bg: "linear-gradient(135deg,#c3cfe2,#c2e9fb)", textDark: true },
  { id: "neutral", label: "Нейтральный", bg: "#ffffff", textDark: true },
  { id: "warm", label: "Тёплый", bg: "linear-gradient(135deg,#ffd6a5,#ffb4a2)", textDark: true },
  { id: "dark", label: "Тёмная", bg: "#071026", textDark: false },
];

function applyThemeById(id: string) {
  const t = THEMES.find((x) => x.id === id) ?? THEMES[0];
  try {
    const el = document.documentElement;
    // set CSS variables used by globals.css
    el.style.setProperty("--mindpet-bg", t.bg);
    el.style.setProperty("--mindpet-text-color", t.textDark ? "#071026" : "#ffffff");

    // also set html attribute for neutral theme so CSS rules can pick it up
    if (t.id === "neutral") el.setAttribute("data-theme", "neutral");
    else el.removeAttribute("data-theme");

    // ensure body inherits color (fallback)
    document.body.style.color = t.textDark ? "#071026" : "#ffffff";
    // keep body transparent so html background shows
    document.body.style.background = "transparent";
  } catch (e) {
    console.warn("ThemeClient.applyTheme error", e);
  }
}

export default function ThemeClient() {
  useEffect(() => {
    // On mount apply saved theme (if any) or default 'dark'
    try {
      const saved = localStorage.getItem("mindpet_theme") || "dark";
      applyThemeById(saved);
    } catch {}

    // listen to storage events (other tabs)
    function onStorage(e: StorageEvent) {
      if (e.key === "mindpet_theme" && typeof e.newValue === "string") {
        applyThemeById(e.newValue);
      }
    }
    window.addEventListener("storage", onStorage);

    // listen to custom events dispatched from components
    function onCustom(e: Event) {
      try {
        const d = (e as CustomEvent).detail;
        if (d && typeof d === "string") {
          localStorage.setItem("mindpet_theme", d);
          applyThemeById(d);
        }
      } catch {}
    }
    window.addEventListener("mindpet:theme", onCustom as EventListener);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("mindpet:theme", onCustom as EventListener);
    };
  }, []);

  return null;
}
