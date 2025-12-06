// components/Anamnesis.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { loadState } from "../lib/localStore";
import { useRouter } from "next/navigation";

type Msg = { role: "user" | "assistant"; text: string };

function pickSingleQuestion(text: string): string {
  if (!text) return "";

  const normalized = text.replace(/\r/g, "");
  const lines = normalized.split("\n").map((s) => s.trim()).filter(Boolean);
  for (const line of lines) {
    if (line.includes("?")) {
      return line.replace(/^\s*\d+[\.\)]\s*/, "").trim();
    }
  }

  const sentences = normalized.split(/(?<=[\.\?\!])\s+/);
  for (const s of sentences) {
    if (s.includes("?")) return s.trim();
  }

  if (sentences.length) return sentences[0].trim();
  return normalized.slice(0, 300).trim();
}

export default function Anamnesis() {
  const router = useRouter();
  // VISIBLE conversation (do not include system prompt here)
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", text: "Здравствуйте. Расскажите, пожалуйста, о ваших текущих переживаниях или симптомах кратко." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [includeDiary, setIncludeDiary] = useState(false);
  const [diaryPreviewCount, setDiaryPreviewCount] = useState(5);
  const listRef = useRef<HTMLDivElement | null>(null);
  const MAX_STEPS = 10;

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  async function loadDiaryEntries(limit = 10) {
    try {
      const all = (await loadState<any[]>("entries")) ?? [];
      const normalized = (Array.isArray(all) ? all : []).map((e) => ({
        text: String(e?.text ?? ""),
        createdAt: e?.createdAt ?? null,
      }));
      return normalized.slice(-limit);
    } catch (err) {
      console.warn("loadDiaryEntries error", err);
      return [];
    }
  }

  async function send(userText?: string) {
    const text = (userText ?? input).trim();
    if (!text) return;

    const userSteps = messages.filter((m) => m.role === "user").length;
    if (userSteps >= MAX_STEPS) {
      alert(`Достигнут лимит анамнеза: ${MAX_STEPS} сообщений.`);
      return;
    }

    // append visible user message
    const newVisible = [...messages, { role: "user", text }];
    setMessages(newVisible);
    setInput("");
    setLoading(true);

    // prepare diary entries if consent
    let diaryEntries: { text: string; createdAt?: string }[] | undefined = undefined;
    if (includeDiary) {
      diaryEntries = await loadDiaryEntries(diaryPreviewCount);
    }

    try {
      // Build payload messages (no system message here; server will inject system instruction for anamnesis)
      const payloadMessages = newVisible.map((m) => ({ role: m.role === "user" ? "user" : "assistant", text: m.text }));

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: payloadMessages,
          source: "anamnesis",
          temperature: 0.15,
          maxTokens: 400,
          diaryEntries,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.ok) {
        const errText = data?.error ?? JSON.stringify(data);
        setMessages((m) => [...m, { role: "assistant", text: `Ошибка: ${errText}` }]);
      } else {
        const rawText = data.text ?? "";
        const singleQ = pickSingleQuestion(rawText);
        const assistantText = singleQ || rawText || "Пустой ответ от модели";
        setMessages((m) => [...m, { role: "assistant", text: assistantText }]);
      }
    } catch (err: any) {
      setMessages((m) => [...m, { role: "assistant", text: `Ошибка сети: ${String(err?.message ?? err)}` }]);
    } finally {
      setLoading(false);
      setTimeout(() => {
        if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
      }, 150);
    }
  }

  return (
    <div style={{ padding: 18, maxWidth: 900, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>Анамнез (психологический)</h2>
        <div>
          <button onClick={() => router.push("/")} style={{ marginRight: 8 }}>
            Главное меню
          </button>
        </div>
      </div>

      <div ref={listRef} style={{ border: "1px solid #eee", padding: 12, borderRadius: 8, height: 320, overflowY: "auto", marginBottom: 12 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ marginBottom: 10, display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
            <div style={{
              maxWidth: "80%",
              background: m.role === "user" ? "#E6F7FF" : "#F3F4F6",
              padding: "8px 10px",
              borderRadius: 10,
              whiteSpace: "pre-wrap"
            }}>
              <div style={{ fontSize: 12, color: "#333", marginBottom: 6 }}>
                <strong>{m.role === "user" ? "Вы" : "Анамнез-бот"}</strong>
              </div>
              <div style={{ fontSize: 14 }}>{m.text}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Кратко опишите, что вы чувствуете..."
          style={{ flex: 1, padding: 10, borderRadius: 6, border: "1px solid #ddd" }}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { send(); } }}
        />
        <button onClick={() => send()} disabled={loading} style={{ padding: "10px 12px" }}>
          {loading ? "..." : "Отправить"}
        </button>
      </div>

      <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 6 }}>
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="checkbox" checked={includeDiary} onChange={(e) => setIncludeDiary(e.target.checked)} />
          <span>Включить последние записи дневника (опционально, по согласию)</span>
        </label>

        {includeDiary && (
          <label style={{ marginLeft: 12 }}>
            Показывать последних
            <select value={diaryPreviewCount} onChange={(e) => setDiaryPreviewCount(Number(e.target.value))} style={{ marginLeft: 8 }}>
              <option value={3}>3</option>
              <option value={5}>5</option>
              <option value={10}>10</option>
            </select>
            записи
          </label>
        )}
      </div>

      <div style={{ marginTop: 8, color: "#6b7280", fontSize: 13 }}>
        Лимит шагов (пользовательских сообщений) для анамнеза: {MAX_STEPS}.
      </div>
    </div>
  );
}
