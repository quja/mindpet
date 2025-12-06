// components/Header.tsx
"use client";

import React from "react";
import { clearAll } from "../lib/localStore";

/**
 * Header with Reset Cache + Sync (opt-in).
 * Reset clears localForage + localStorage keys used by the app.
 */

export default function Header() {
  async function resetCache() {
    if (!confirm("Вы уверены? Это удалит локальные данные (питомец, записи, достижения).")) return;
    try {
      // use library clearAll (wraps localforage instance)
      await clearAll();
      // remove onboarding flags etc.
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
    <header className="flex items-center justify-between py-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">MindPet</h1>
        <p className="text-sm text-slate-500">Отслеживай настроение и заботься о питомце</p>
      </div>

      <div className="flex items-center gap-2">
        <button
          className="px-3 py-2 rounded bg-slate-100 text-sm text-slate-700 hover:bg-slate-200"
          onClick={() => alert("Sync: опция доступна при включении бэкапа (opt-in).")}
          title="Включить опциональный бэкап"
        >
          Sync
        </button>

        <button
          className="px-3 py-2 rounded bg-red-500 text-white text-sm hover:bg-red-600"
          onClick={resetCache}
          title="Сбросить локальный кэш приложения"
        >
          Reset Cache
        </button>
      </div>
    </header>
  );
}
