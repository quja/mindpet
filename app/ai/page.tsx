// app/ai/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AskAIPage() {
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<{ role: string; text: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const MAX_MESSAGES = 5;
  const router = useRouter();

  async function sendMessage() {
    const text = input.trim();
    if (!text) return;

    const userCount = history.filter((h) => h.role === "user").length;
    if (userCount >= MAX_MESSAGES) {
      alert(`Достигнут лимит в ${MAX_MESSAGES} сообщений.`);
      return;
    }

    const visible = [...history, { role: "user", text }];
    setHistory(visible);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: visible,
          source: "ask",
          temperature: 0.25,
          maxTokens: 300,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setHistory((h) => [...h, { role: "assistant", text: `Ошибка: ${data?.error ?? JSON.stringify(data)}` }]);
      } else {
        setHistory((h) => [...h, { role: "assistant", text: data.text ?? "Пустой ответ" }]);
      }
    } catch (err: any) {
      setHistory((h) => [...h, { role: "assistant", text: `Ошибка сети: ${String(err?.message ?? err)}` }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ padding: 20, maxWidth: 900, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1>Спросить нейросеть</h1>
        <div>
          <button onClick={() => router.back()} style={{ marginRight: 8 }}>Назад</button>
          <button onClick={() => router.push("/")} style={{ marginRight: 0 }}>Главное меню</button>
        </div>
      </div>

      <div style={{ marginTop: 12, border: "1px solid #e5e7eb", padding: 12, borderRadius: 8, minHeight: 220, maxHeight: "60vh", overflowY: "auto" }}>
        {history.length === 0 && <div style={{ color: "#6b7280" }}>Начните диалог — в рамках лимита {MAX_MESSAGES} сообщений от пользователя.</div>}
        {history.map((m, i) => (
          <div key={i} style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: "#374151" }}><b>{m.role === "user" ? "Вы:" : "AI:"}</b></div>
            <div style={{ marginTop: 4 }}>{m.text}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <input
          placeholder="Введите сообщение…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={{ flex: 1, padding: 10, borderRadius: 6, border: "1px solid #ccc" }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
        />
        <button onClick={sendMessage} disabled={loading} style={{ padding: "10px 14px", borderRadius: 6, background: "#2563eb", color: "#fff", border: "none" }}>
          {loading ? "..." : "Отправить"}
        </button>
      </div>

      <div style={{ marginTop: 8, color: "#6b7280", fontSize: 13 }}>
        Лимит сообщений: {MAX_MESSAGES} (можно увеличить для платных пользователей).
      </div>
    </div>
  );
}
