// components/Header.tsx
"use client";

import React from "react";
import Link from "next/link";
import PaletteSelector from "./PaletteSelector";

/**
 * Header layout — три зоны:
 *  - left spacer (для визуального баланса)
 *  - center: бренд (ближе к центру экрана)
 *  - right: palette + controls
 *
 * Цвет текста синхронизируется с --app-text-color, установленным inline-скриптом/PaletteSelector/ThemeClient.
 */

export default function Header() {
  async function resetCache() {
    if (!confirm("Вы уверены? Это удалит локальные данные (питомец, записи, достижения).")) return;
    try {
      const { default: localforage } = await import("localforage");
      await localforage.clear();
      localStorage.removeItem("onboard_seen");
      localStorage.removeItem("mindpet_gang_token");
      alert("Кэш очищен. Страница будет перезагружена.");
      location.reload();
    } catch (e) {
      console.error(e);
      alert("Ошибка при очистке кэша.");
    }
  }

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 110,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        padding: "12px 18px",
        boxSizing: "border-box",
        backdropFilter: "saturate(120%) blur(6px)",
        WebkitBackdropFilter: "saturate(120%) blur(6px)",
        borderBottom: "1px solid rgba(0,0,0,0.06)",
        background: "linear-gradient(rgba(255,255,255,0.02), rgba(255,255,255,0.02))",
      }}
    >
      {/* left spacer */}
      <div style={{ flex: 1 }} />

      {/* center: brand */}
      <div style={{ flex: 0, textAlign: "center", pointerEvents: "none" }}>
        <div style={{ display: "inline-block", textAlign: "left", pointerEvents: "auto" }}>
          <div style={{ fontWeight: 800, fontSize: 18, color: "var(--app-text-color, #fff)", lineHeight: 1 }}>
            MindPet
          </div>
          <div style={{ fontSize: 12, opacity: 0.95, color: "var(--app-text-color, rgba(255,255,255,0.9))", marginTop: 2 }}>
            Отслеживай настроение, веди дневник и заботься о питомце
          </div>
        </div>
      </div>

      {/* right: palette + small controls */}
      <div style={{ flex: 1, display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <PaletteSelector size={36} />
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            onClick={() => alert("Sync: опция доступна при включении бэкапа (opt-in).")}
            title="Включить опциональный бэкап"
            style={{
              padding: "8px 10px",
              borderRadius: 8,
              border: "1px solid rgba(0,0,0,0.06)",
              background: "transparent",
              color: "var(--app-text-color, #fff)",
              cursor: "pointer",
            }}
          >
            Sync
          </button>

          <button
            onClick={resetCache}
            title="Сбросить локальный кэш приложения"
            style={{
              padding: "8px 10px",
              borderRadius: 8,
              border: "1px solid rgba(0,0,0,0.06)",
              background: "transparent",
              color: "var(--app-text-color, #fff)",
              cursor: "pointer",
            }}
          >
            Reset Cache
          </button>
        </div>
      </div>
    </header>
  );
}
