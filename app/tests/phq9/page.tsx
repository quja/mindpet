// app/tests/phq9/page.tsx
"use client";

import React, { useState } from "react";
import { loadState, saveState } from "../../../lib/localStore";
import Link from "next/link";

const QUESTIONS = [
  "Мало интереса или удовольствия от дел",
  "Печаль, уныние, безнадёжность",
  "Проблемы со сном (бессонница/сонливость)",
  "Чувство усталости или недостаток энергии",
  "Проблемы с аппетитом (переедание/потеря аппетита)",
  "Чувство плохого отношения к себе — неудачник(ца)",
  "Проблемы с концентрацией внимания",
  "Замедленные или беспокойные движения",
  "Мысли о том, что было бы лучше умереть/вред себе",
];

const STORAGE_KEY = "mindpet_phq9_results";

export default function PHQ9Page() {
  const [answers, setAnswers] = useState<number[]>(Array(QUESTIONS.length).fill(-1));
  const [saving, setSaving] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);

  const setAnswer = (i: number, v: number) => {
    const copy = [...answers];
    copy[i] = v;
    setAnswers(copy);
  };

  const score = () => answers.reduce((s, a) => s + (a >= 0 ? a : 0), 0);

  const interpret = (s: number) => {
    if (s >= 20) return "Серьёзная депрессия (скорее всего)";
    if (s >= 15) return "Умеренная до тяжёлой депрессии";
    if (s >= 10) return "Умеренная депрессия";
    if (s >= 5) return "Мягкая депрессия";
    return "Нормальное / минимальное";
  };

  const submit = async () => {
    if (answers.some((a) => a < 0)) {
      if (!confirm("Некоторые вопросы не отвечены. Сохранить результат частично?")) return;
    }
    setSaving(true);
    const s = score();
    const rec = { id: Math.random().toString(36).slice(2, 9), score: s, interpretation: interpret(s), answers, createdAt: new Date().toISOString() };
    const existing = (await loadState<any[]>(STORAGE_KEY)) ?? [];
    await saveState(STORAGE_KEY, [rec, ...existing]);
    setLastResult(rec);
    setSaving(false);
    alert("Результат сохранён.");
  };

  return (
    <main style={{ padding: 24 }}>
      <h1>PHQ-9</h1>
      <p>Оцените, как часто вы испытывали перечисленное за последние 2 недели (0 — совсем не, 3 — почти каждый день).</p>

      <div style={{ marginTop: 12 }}>
        {QUESTIONS.map((q, i) => (
          <div key={i} style={{ marginBottom: 10, paddingBottom: 10, borderBottom: "1px solid #f0f0f0" }}>
            <div style={{ fontWeight: 600 }}>{i + 1}. {q}</div>
            <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
              {[0, 1, 2, 3].map((val) => (
                <button key={val} onClick={() => setAnswer(i, val)} style={{ padding: "6px 8px", border: answers[i] === val ? "2px solid #0b84ff" : "1px solid #ddd" }}>{val}</button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 12 }}>
        <b>Счёт: {score()}</b> — {interpret(score())}
      </div>

      <div style={{ marginTop: 12 }}>
        <button onClick={submit} disabled={saving}>{saving ? "Сохраняем..." : "Сохранить результат"}</button>
        <Link href="/"><button style={{ marginLeft: 8 }}>← Назад</button></Link>
      </div>

      {lastResult && (
        <div style={{ marginTop: 12, padding: 8, border: "1px solid #eee" }}>
          <div>Последний результат: {lastResult.score} — {lastResult.interpretation}</div>
          <div style={{ fontSize: 12, color: "#666" }}>{new Date(lastResult.createdAt).toLocaleString()}</div>
        </div>
      )}
    </main>
  );
}
