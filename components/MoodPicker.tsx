// components/MoodPicker.tsx
"use client";

import React, { useEffect, useState } from "react";
import { loadState, saveState } from "../lib/localStore";

type MoodEntry = {
  date: string; // YYYY-MM-DD
  score: number; // 1..5
  emoji: string;
  description?: string;
  createdAt: number;
};

const STORAGE_KEY = "moodEntries";

const MOODS: { score: number; emoji: string; label: string }[] = [
  { score: 1, emoji: "😞", label: "Очень плохо" },
  { score: 2, emoji: "😕", label: "Плохо" },
  { score: 3, emoji: "😐", label: "Нормально" },
  { score: 4, emoji: "🙂", label: "Хорошо" },
  { score: 5, emoji: "🤩", label: "Отлично" },
];

function todayDate() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

export default function MoodPicker({ onSaved }: { onSaved?: (entry: MoodEntry) => void }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [desc, setDesc] = useState("");
  const [loading, setLoading] = useState(false);
  const [todayEntry, setTodayEntry] = useState<MoodEntry | null>(null);

  useEffect(() => {
    (async () => {
      const all = (await loadState<MoodEntry[]>(STORAGE_KEY)) || [];
      const t = todayDate();
      const found = (all as MoodEntry[]).find((e) => e.date === t) ?? null;
      if (found) {
        setTodayEntry(found);
        setSelected(found.score);
        setDesc(found.description ?? "");
      }
    })();
  }, []);

  async function save() {
    if (!selected) return alert("Выберите настроение смайлом.");
    setLoading(true);
    try {
      const date = todayDate();
      const entry: MoodEntry = {
        date,
        score: selected,
        emoji: MOODS.find((m) => m.score === selected)!.emoji,
        description: desc.trim(),
        createdAt: Date.now(),
      };

      const all = (await loadState<MoodEntry[]>(STORAGE_KEY)) || [];
      // replace same date
      const filtered = ((all as MoodEntry[]) || []).filter((e) => e.date !== date);
      filtered.push(entry);
      // keep sorted
      filtered.sort((a, b) => (a.date > b.date ? 1 : -1));
      await saveState(STORAGE_KEY, filtered);
      setTodayEntry(entry);
      if (onSaved) onSaved(entry);
      alert("Настроение сохранено.");
    } catch (err) {
      console.warn("save mood error", err);
      alert("Ошибка сохранения.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ padding: 12, borderRadius: 12, background: "rgba(255,255,255,0.6)" }}>
      <h3 style={{ marginTop: 0 }}>Как вы сейчас?</h3>

      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10 }}>
        {MOODS.map((m) => (
          <button
            key={m.score}
            onClick={() => setSelected(m.score)}
            style={{
              fontSize: 24,
              padding: 8,
              borderRadius: 10,
              border: selected === m.score ? "2px solid #111827" : "1px solid rgba(0,0,0,0.08)",
              background: selected === m.score ? "rgba(0,0,0,0.05)" : "transparent",
              cursor: "pointer",
            }}
            aria-pressed={selected === m.score}
            title={m.label}
          >
            {m.emoji}
          </button>
        ))}
      </div>

      <textarea
        placeholder="Опишите своё настроение сегодня (необязательно)"
        value={desc}
        onChange={(e) => setDesc(e.target.value)}
        style={{ width: "100%", minHeight: 80, padding: 10, borderRadius: 8, border: "1px solid rgba(0,0,0,0.08)", resize: "vertical" }}
      />

      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <button onClick={save} disabled={loading} style={{ padding: "8px 12px", borderRadius: 8, background: "#2563eb", color: "#fff", border: "none" }}>
          {loading ? "Сохраняем..." : "Сохранить настроение"}
        </button>
        <button onClick={() => { setSelected(null); setDesc(""); }} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #e5e7eb", background: "transparent" }}>
          Очистить
        </button>
      </div>

      {todayEntry && (
        <div style={{ marginTop: 10, color: "#374151" }}>
          <strong>Сегодня:</strong> {todayEntry.emoji} {todayEntry.description ? `— ${todayEntry.description}` : ""}
        </div>
      )}
    </div>
  );
}
