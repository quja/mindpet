// components/WeeklyMood.tsx
"use client";

import React, { useEffect, useState } from "react";
import { loadState } from "../lib/localStore";

type MoodEntry = {
  date: string;
  score: number;
  emoji: string;
  description?: string;
  createdAt: number;
};

const STORAGE_KEY = "moodEntries";

function genLastNDates(n: number) {
  const arr: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    arr.push(d.toISOString().slice(0, 10));
  }
  return arr;
}

export default function WeeklyMood() {
  const [entries, setEntries] = useState<Record<string, MoodEntry>>({});
  useEffect(() => {
    (async () => {
      const all = (await loadState<MoodEntry[]>(STORAGE_KEY)) || [];
      const map: Record<string, MoodEntry> = {};
      (all as MoodEntry[]).forEach((e) => (map[e.date] = e));
      setEntries(map);
    })();
  }, []);

  const last7 = genLastNDates(7);
  const avg =
    last7.reduce((acc, d) => acc + (entries[d]?.score ?? 0), 0) / Math.max(1, last7.filter((d) => entries[d]).length);

  return (
    <div style={{ padding: 12, borderRadius: 12, background: "rgba(255,255,255,0.6)" }}>
      <h3 style={{ marginTop: 0 }}>Настроение за неделю</h3>
      <div style={{ display: "flex", gap: 8 }}>
        {last7.map((d) => {
          const e = entries[d];
          return (
            <div key={d} style={{ width: 56, textAlign: "center" }}>
              <div style={{
                fontSize: 22,
                height: 40,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 8,
                background: e ? "rgba(16,185,129,0.12)" : "transparent",
                border: e ? "1px solid rgba(16,185,129,0.18)" : "1px dashed rgba(0,0,0,0.05)"
              }}>
                {e?.emoji ?? "—"}
              </div>
              <div style={{ fontSize: 11, color: "#6b7280", marginTop: 6 }}>
                {new Date(d).toLocaleDateString(undefined, { day: "2-digit", month: "short" })}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 10, color: "#374151" }}>
        {isNaN(avg) ? "Нет данных за неделю" : <>Среднее настроение: <strong>{avg.toFixed(2)}</strong></>}
      </div>
    </div>
  );
}
