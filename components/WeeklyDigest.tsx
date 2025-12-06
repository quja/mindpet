// components/WeeklyDigest.tsx
"use client";

import React, { useEffect, useState } from "react";
import { loadState, saveState, removeState, exportAll } from "../lib/localStore";

/**
 * WeeklyDigest — показывает краткую сводку, позволяет выбрать ежедневное настроение
 * и сохранить небольшое текстовое описание самочувствия.
 *
 * Хранение:
 *  key per day: mindpet_mood_YYYY-MM-DD => { mood: string, note: string, createdAt }
 */

type MoodEntry = {
  mood: string;
  note?: string;
  createdAt: string;
};

const MOODS = [
  { id: "terrible", emoji: "😭", label: "Ужасно" },
  { id: "sad", emoji: "😞", label: "Плохо" },
  { id: "neutral", emoji: "😐", label: "Нейтрально" },
  { id: "good", emoji: "🙂", label: "Хорошо" },
  { id: "great", emoji: "😊", label: "Отлично" },
];

function todayKey() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `mindpet_mood_${yyyy}-${mm}-${dd}`;
}

function formatShortDate(key: string) {
  // key = mindpet_mood_YYYY-MM-DD
  const parts = key.split("_");
  const date = parts[2];
  return date;
}

export default function WeeklyDigest() {
  const [todayEntry, setTodayEntry] = useState<MoodEntry | null>(null);
  const [note, setNote] = useState<string>("");
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [history, setHistory] = useState<Record<string, MoodEntry>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        // load today
        const tk = todayKey();
        const t = await loadState<MoodEntry>(tk);
        if (t) {
          setTodayEntry(t);
          setSelectedMood(t.mood);
          setNote(t.note ?? "");
        } else {
          setTodayEntry(null);
          setSelectedMood(null);
          setNote("");
        }

        // load keys and last 7 days using exportAll (faster to enumerate)
        const raw = await exportAll();
        const parsed = JSON.parse(raw);
        const data = parsed?.data ?? parsed ?? {};
        const moodKeys = Object.keys(data).filter((k) => typeof k === "string" && (k as string).startsWith("mindpet_mood_")) as string[];
        // take last 14 keys to filter for last 7 days in case storage has more
        const lastKeys = moodKeys.sort().slice(-14);
        const result: Record<string, MoodEntry> = {};
        for (const k of lastKeys) {
          const v = (data as any)[k] as MoodEntry | undefined;
          if (v) result[k] = v;
        }
        setHistory(result);
      } catch (e) {
        console.error("WeeklyDigest load error:", e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const saveToday = async () => {
    const key = todayKey();
    const entry: MoodEntry = { mood: selectedMood ?? "neutral", note: note.trim(), createdAt: new Date().toISOString() };
    try {
      await saveState(key, entry);
      setTodayEntry(entry);
      setHistory((prev) => ({ ...prev, [key]: entry }));
      alert("Настроение сохранено.");
    } catch (e) {
      console.error("save today failed:", e);
      alert("Ошибка сохранения.");
    }
  };

  const clearToday = async () => {
    const key = todayKey();
    try {
      await removeState(key);
      setTodayEntry(null);
      setSelectedMood(null);
      setNote("");
      const newHist = { ...history };
      delete newHist[key];
      setHistory(newHist);
    } catch (e) {
      console.error("clear today failed:", e);
    }
  };

  // build last 7 days array (ordered ascending)
  const last7 = (() => {
    const arr: { key: string; date: string; entry?: MoodEntry }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const key = `mindpet_mood_${yyyy}-${mm}-${dd}`;
      arr.push({ key, date: `${dd}.${mm}`, entry: history[key] });
    }
    return arr;
  })();

  return (
    <div style={{ padding: 12, border: "1px solid #eee", borderRadius: 8, background: "#fff" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ margin: 0 }}>Ежедневное самочувствие</h3>
        <div style={{ fontSize: 12, color: "#666" }}>Выберите настроение на сегодня и опишите самочувствие</div>
      </div>

      <div style={{ marginTop: 12 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {MOODS.map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectedMood(m.id)}
              style={{
                padding: "8px 10px",
                borderRadius: 8,
                border: selectedMood === m.id ? "2px solid #0b84ff" : "1px solid #ddd",
                background: selectedMood === m.id ? "#f0f9ff" : "#fff",
                cursor: "pointer",
                minWidth: 80,
                display: "flex",
                alignItems: "center",
                gap: 8,
                justifyContent: "center",
              }}
            >
              <span style={{ fontSize: 18 }}>{m.emoji}</span>
              <span style={{ fontSize: 13 }}>{m.label}</span>
            </button>
          ))}
        </div>

        <div style={{ marginTop: 12 }}>
          <textarea
            placeholder="Кратко опишите самочувствие (утро, симптомы, настроение за день)..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #ddd" }}
          />
        </div>

        <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
          <button onClick={saveToday}>Сохранить сегодня</button>
          <button onClick={clearToday}>Сбросить сегодня</button>
        </div>
      </div>

      <div style={{ marginTop: 16 }}>
        <h4 style={{ margin: "8px 0" }}>Последние 7 дней</h4>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {last7.map((d) => {
            const entry = d.entry;
            const mood = entry ? MOODS.find((m) => m.id === entry.mood) : null;
            return (
              <div key={d.key} style={{ width: 120, padding: 8, borderRadius: 6, border: "1px solid #eee", background: "#fafafa" }}>
                <div style={{ fontSize: 12, color: "#666" }}>{d.date}</div>
                <div style={{ fontSize: 20, marginTop: 6 }}>{mood ? mood.emoji : "—"}</div>
                <div style={{ fontSize: 12, marginTop: 6, minHeight: 28 }}>{entry?.note ? (entry.note.length > 40 ? entry.note.slice(0, 40) + "…" : entry.note) : (entry ? "Без описания" : "Нет данных")}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
