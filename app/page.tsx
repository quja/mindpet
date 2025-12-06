// app/page.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import { loadState, saveState } from "../lib/localStore";
import Link from "next/link";

type PetShape = {
  name?: string;
  species: string;
  color?: string;
  personality?: string;
  imageUrl?: string | null;
  xp?: number;
  streak?: number;
  mood?: string | null;
  lastVisit?: string | null;
};

type MoodEntry = { date: string; mood: number | null; note?: string };

const THEMES = [
  { id: "duo", label: "Лайм", bg: "linear-gradient(135deg,#d7ffd9,#b6f6d0)", textDark: true },
  { id: "sea", label: "Морская", bg: "linear-gradient(135deg,#a8edea,#fed6e3)", textDark: true },
  { id: "dawn", label: "Рассвет", bg: "linear-gradient(135deg,#ffd89b,#ffb4a2)", textDark: true },
  { id: "twilight", label: "Сумерки", bg: "linear-gradient(135deg,#c3cfe2,#c2e9fb)", textDark: true },
  { id: "neutral", label: "Нейтральный", bg: "#ffffff", textDark: true },
  { id: "warm", label: "Тёплый", bg: "linear-gradient(135deg,#ffd6a5,#ffb4a2)", textDark: true },
  { id: "dark", label: "Тёмная", bg: "#071026", textDark: false },
];

function formatDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

/* expose theme change event (ThemeClient listens to it) */
function dispatchTheme(id: string) {
  try {
    window.dispatchEvent(new CustomEvent("mindpet:theme", { detail: id }));
  } catch {}
}

export default function HomePage() {
  const [pet, setPet] = useState<PetShape | null>(null);
  const [themeId, setThemeId] = useState<string>(() => (typeof window !== "undefined" ? localStorage.getItem("mindpet_theme") || "dark" : "dark"));
  const [textDark, setTextDark] = useState<boolean>(false);
  const [moodEntries, setMoodEntries] = useState<MoodEntry[]>([]);
  const [avgMood, setAvgMood] = useState<number | null>(null);

  const [moodNote, setMoodNote] = useState<string>("");
  const [moodSelected, setMoodSelected] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const p = (await loadState<PetShape>("pet")) as PetShape | null;
        if (p) setPet(p);
      } catch (e) {
        console.warn("load pet", e);
      }
    })();

    const saved = localStorage.getItem("mindpet_theme") || "dark";
    setThemeId(saved);
    setTextDark(saved !== "dark" ? true : false);
    dispatchTheme(saved);

    refreshMoodEntries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onThemeClick(id: string) {
    setThemeId(id);
    setTextDark(THEMES.find((t) => t.id === id)?.textDark ?? false);
    localStorage.setItem("mindpet_theme", id);
    dispatchTheme(id);
  }

  async function refreshMoodEntries() {
    try {
      const arr = (await loadState<MoodEntry[]>("mood_entries")) as MoodEntry[] | null;
      const list = arr ?? [];
      setMoodEntries(list);

      const today = new Date();
      const last7 = new Array(7).fill(null).map((_, i) => {
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i));
        return formatDate(d);
      });
      const values = list.filter((e) => last7.includes(e.date)).map((e) => e.mood).filter((v) => typeof v === "number") as number[];
      if (values.length) {
        const avg = values.reduce((a, b) => (a as number) + (b as number), 0) / values.length;
        setAvgMood(Math.round((avg + Number.EPSILON) * 100) / 100);
      } else {
        setAvgMood(null);
      }
    } catch (err) {
      console.warn("refreshMoodEntries", err);
      setMoodEntries([]);
      setAvgMood(null);
    }
  }

  function weeklyDays() {
    const today = new Date();
    return new Array(7).fill(null).map((_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i));
      const key = formatDate(d);
      const found = moodEntries.find((m) => m.date === key);
      return found ?? null;
    });
  }

  async function saveMood() {
    const date = formatDate(new Date());
    const entry: MoodEntry = { date, mood: moodSelected, note: moodNote || undefined };

    try {
      const arr = (await loadState<MoodEntry[]>("mood_entries")) as MoodEntry[] | null;
      const filtered = (arr ?? []).filter((e) => e.date !== date);
      filtered.push(entry);
      await saveState("mood_entries", filtered);
      setMoodSelected(null);
      setMoodNote("");
      refreshMoodEntries();

      // grant pet XP for logging mood
      const p = (await loadState<PetShape>("pet")) as PetShape | null;
      if (p) {
        const newXp = (p.xp ?? 0) + 5;
        const newPet = { ...p, xp: newXp };
        await saveState("pet", newPet);
        setPet(newPet);
      }
    } catch (err) {
      console.warn("saveMood error", err);
    }
  }

  /* Pet moods used for animations and XP */
  const PET_MOODS = [
    { id: "calm", label: "🙂 Норм", emoji: "🙂", desc: "обычная активность", xp: 1 },
    { id: "happy", label: "😄 Рад", emoji: "😄", desc: "серия ≥3 дня", xp: 3 },
    { id: "energetic", label: "🤩 В ударе", emoji: "🤩", desc: "серия ≥7 дней", xp: 6 },
    { id: "sad", label: "😢 Грустно", emoji: "😢", desc: "низкая активность", xp: 0 },
  ];

  async function setPetMood(moodId: string) {
    try {
      const p = (await loadState<PetShape>("pet")) as PetShape | null;
      if (!p) return alert("Сначала создайте питомца");
      const moodObj = PET_MOODS.find((m) => m.id === moodId)!;
      const newXp = (p.xp ?? 0) + (moodObj.xp ?? 0);
      const newPet = { ...p, mood: moodId, xp: newXp };
      await saveState("pet", newPet);
      setPet(newPet);
    } catch (e) {
      console.warn("setPetMood", e);
    }
  }

  const days = weeklyDays();

  /* ========= ANIMATION LOGIC =========
     Decide class and overlays based on pet.xp and pet.mood
  */
  const animState = useMemo(() => {
    if (!pet) return { animClass: "pet-anim--idle", glow: false, rain: false, hearts: false };

    const xp = pet.xp ?? 0;
    const mood = pet.mood ?? "calm";

    // default
    let animClass = "pet-anim--idle";
    if (xp >= 30) animClass = "pet-anim--energetic";
    else if (xp >= 8) animClass = "pet-anim--active";

    // overlays
    const rain = mood === "sad";
    const hearts = mood === "happy" || mood === "energetic";
    const glow = xp >= 20;

    return { animClass, glow, rain, hearts };
  }, [pet]);

  // small helper to render heart icons (3)
  function HeartsOverlay() {
    return (
      <div className="overlay-hearts" aria-hidden>
        <span className="heart" style={{ color: "#ff4d6d" }}>❤</span>
        <span className="heart" style={{ color: "#ff7aa2" }}>❤</span>
        <span className="heart" style={{ color: "#ffb3c7" }}>❤</span>
        <span className="heart" style={{ color: "#ffd1e0" }}>❤</span>
      </div>
    );
  }

  // ========= layout styles inline kept as before =========
  const wrapperStyle: React.CSSProperties = { minHeight: "100vh", width: "100%", overflowX: "hidden", paddingBottom: 40 };
  const pageContainer: React.CSSProperties = { display: "flex", gap: 20, maxWidth: 1200, margin: "0 auto", padding: "20px", paddingLeft: "calc(20px + 150px)", boxSizing: "border-box", alignItems: "start" };
  const leftColStyle: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 16, minWidth: 260, maxWidth: 320, flexGrow: 0 };
  const centerStyle: React.CSSProperties = { flexGrow: 1, minWidth: 420, maxWidth: 640 };
  const cardBg = themeId === "neutral" ? "rgba(255,255,255,0.95)" : "rgba(7,10,20,0.6)";
  const textColor = textDark ? "#071026" : "#fff";
  const subtleBorder = themeId === "neutral" ? "1px solid rgba(10,10,10,0.06)" : "1px solid rgba(255,255,255,0.06)";

  return (
    <div style={wrapperStyle}>
      <header className="app-header" role="banner" style={{ color: textColor }}>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <div style={{ fontWeight: 800, fontSize: 20, color: textColor }}>MindPet</div>
          <div style={{ opacity: 0.85, fontSize: 13, color: textColor }}>
            Отслеживай настроение, веди дневник и заботься о питомце.
          </div>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          {THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => onThemeClick(t.id)}
              title={t.label}
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                border: themeId === t.id ? `2px solid ${textColor}` : subtleBorder,
                background: t.bg,
                cursor: "pointer",
              }}
            />
          ))}
        </div>
      </header>

      <main style={pageContainer}>
        {/* LEFT */}
        <div style={leftColStyle}>
          <div style={{ padding: 12, borderRadius: 12, background: cardBg, textAlign: "center", border: subtleBorder }}>
            <div
              className={`pet-wrapper ${animState.animClass} ${animState.glow ? "pet-glow" : ""}`}
              style={{ background: themeId === "neutral" ? "#fff" : "rgba(255,255,255,0.06)" }}
            >
              {pet?.imageUrl ? (
                <img src={pet.imageUrl} alt={pet.name ?? pet.species} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
              ) : (
                <div style={{ color: textColor }}><b>Питомец не создан</b></div>
              )}

              {/* overlays */}
              {animState.rain && <div className={`overlay-rain pet-overlay--rain`} aria-hidden />}
              {animState.hearts && <HeartsOverlay />}
            </div>

            {pet ? (
              <div style={{ marginTop: 8, color: textColor }}>
                <div style={{ fontWeight: 700 }}>{pet.name ?? pet.species}</div>
                <div style={{ fontSize: 12, opacity: 0.85 }}>{pet.personality}</div>

                <div style={{ marginTop: 8, display: "flex", gap: 8, justifyContent: "center", alignItems: "center" }}>
                  <div style={{ fontSize: 12, opacity: 0.9 }}>XP: <strong>{pet.xp ?? 0}</strong></div>
                  <div style={{ fontSize: 12, opacity: 0.9 }}>Streak: <strong>{pet.streak ?? 0}</strong></div>
                </div>

                <div style={{ marginTop: 10 }}>
                  <Link href="/create"><button className="btn" style={{ background: "#10b981", color: "#fff" }}>Создать другого питомца</button></Link>
                </div>

                <div style={{ marginTop: 12, display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
                  {PET_MOODS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setPetMood(m.id)}
                      className="btn"
                      style={{
                        background: pet.mood === m.id ? (themeId === "neutral" ? "#f3f4f6" : "rgba(255,255,255,0.08)") : "transparent",
                        color: pet.mood === m.id ? (themeId === "neutral" ? "#071026" : "#fff") : textColor,
                        border: pet.mood === m.id ? `1px solid ${themeId === "neutral" ? "#e5e7eb" : "rgba(255,255,255,0.08)"}` : `1px solid ${themeId === "neutral" ? "rgba(10,10,10,0.06)" : "rgba(255,255,255,0.06)"}`,
                        padding: "6px 8px",
                        fontSize: 13,
                      }}
                      title={m.desc}
                    >
                      {m.emoji} {m.label.split(" ")[0]}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ marginTop: 8, color: textColor }}>
                <Link href="/create"><button className="btn btn-cta">Создать питомца</button></Link>
              </div>
            )}
          </div>

          <div style={{ padding: 12, borderRadius: 12, background: cardBg, border: subtleBorder }}>
            <div style={{ fontWeight: 700, color: textColor, marginBottom: 8 }}>Быстрые действия</div>
            <div style={{ display: "grid", gap: 10 }}>
              <Link href="/ai"><button className="btn btn-cta">Спросить нейросеть</button></Link>
              <Link href="/anamnesis"><button className="btn" style={{ background: textDark ? "#fff" : "rgba(255,255,255,0.9)", color: textDark ? "#071026" : "#071026" }}>Создать анамнез</button></Link>
              <Link href="/tests"><button className="btn" style={{ background: textDark ? "#fff" : "rgba(255,255,255,0.9)", color: textDark ? "#071026" : "#071026" }}>Пройти тесты</button></Link>
            </div>
          </div>
        </div>

        {/* CENTER */}
        <div style={centerStyle}>
          <div style={{ padding: 16, borderRadius: 12, background: cardBg, border: subtleBorder }}>
            <h3 style={{ color: textColor, marginTop: 0 }}>Сегодня</h3>

            <textarea
              placeholder="Опишите своё настроение..."
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              style={{
                width: "100%",
                minHeight: 120,
                borderRadius: 10,
                padding: 12,
                background: themeId === "neutral" ? "#fff" : "rgba(255,255,255,0.06)",
                border: "none",
                color: textColor,
                resize: "vertical",
              }}
            />

            <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
              {[1,2,3,4,5].map((v) => (
                <button
                  key={v}
                  onClick={() => setMoodSelected(v)}
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 12,
                    background: moodSelected === v ? "#10b981" : "transparent",
                    border: "1px solid rgba(255,255,255,0.15)",
                    fontSize: 24,
                    color: textColor,
                    cursor: "pointer"
                  }}
                >
                  {v === 1 ? "😢" : v === 2 ? "😕" : v === 3 ? "😐" : v === 4 ? "🙂" : "😄"}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <button onClick={saveMood} className="btn btn-cta">Сохранить</button>
              <button onClick={() => { setMoodNote(""); setMoodSelected(null); }} className="btn btn-ghost" style={{ border: `1px solid rgba(255,255,255,0.3)` }}>Очистить</button>
              <Link href="/diary"><button className="btn" style={{ background: "#10b981", color: "#fff" }}>Дневник</button></Link>
            </div>

            <div style={{ marginTop: 18, padding: 12, borderRadius: 10, background: themeId === "neutral" ? "#fff" : "rgba(255,255,255,0.08)" }}>
              <h4 style={{ marginTop: 0, color: textColor }}>Настроение за неделю</h4>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                {days.map((d, i) => {
                  const icon = d?.mood ? ["😢","😕","😐","🙂","😄"][d.mood - 1] : "—";
                  return (
                    <div key={i} style={{ textAlign: "center", width: 36, color: textColor }}>
                      <div style={{ fontSize: 20 }}>{icon}</div>
                      <div style={{ fontSize: 10, opacity: 0.8 }}>{d ? d.date.slice(5) : ""}</div>
                    </div>
                  );
                })}
              </div>
              <div style={{ marginTop: 8, opacity: 0.8, color: textColor }}>Сводка за 7 дней · Среднее: {avgMood ?? "—"}</div>
            </div>
          </div>
        </div>

        {/* RIGHT spacer */}
        <div style={{ width: 260 }} />
      </main>
    </div>
  );
}
