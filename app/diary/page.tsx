// app/diary/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { loadState, saveState } from "../../lib/localStore";
import Link from "next/link";

type Entry = {
  id: string;
  title?: string;
  body: string;
  createdAt: string;
  mood?: string;
};

const STORAGE_KEY = "mindpet_entries";

export default function DiaryPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [mood, setMood] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const list = (await loadState<Entry[]>(STORAGE_KEY)) ?? [];
      setEntries(list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)));
    })();
  }, []);

  const saveEntry = async () => {
    if (!body.trim()) return alert("Напишите заметку.");
    setSaving(true);
    const e: Entry = { id: Math.random().toString(36).slice(2, 9), title: title.trim(), body: body.trim(), mood: mood || undefined, createdAt: new Date().toISOString() };
    const next = [e, ...entries];
    await saveState(STORAGE_KEY, next);
    setEntries(next);
    setTitle("");
    setBody("");
    setMood("");
    setSaving(false);
  };

  const remove = async (id: string) => {
    if (!confirm("Удалить запись?")) return;
    const next = entries.filter((x) => x.id !== id);
    await saveState(STORAGE_KEY, next);
    setEntries(next);
  };

  return (
    <main style={{ padding: 24 }}>
      <h1>Дневник</h1>

      <section style={{ marginTop: 12, marginBottom: 16 }}>
        <h3>Новая запись</h3>
        <input placeholder="Заголовок (необязательно)" value={title} onChange={(e) => setTitle(e.target.value)} style={{ width: "100%", padding: 8, marginBottom: 8 }} />
        <textarea placeholder="Опишите свое состояние, симптомы, события..." value={body} onChange={(e) => setBody(e.target.value)} rows={4} style={{ width: "100%", padding: 8 }} />
        <input placeholder="Ключевое настроение (optional)" value={mood} onChange={(e) => setMood(e.target.value)} style={{ width: "100%", padding: 8, marginTop: 8 }} />
        <div style={{ marginTop: 8 }}>
          <button onClick={saveEntry} disabled={saving}>{saving ? "Сохраняем..." : "Сохранить запись"}</button>
        </div>
      </section>

      <section>
        <h3>Сохранённые записи ({entries.length})</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 8 }}>
          {entries.length === 0 && <div>Записей пока нет.</div>}
          {entries.map((e) => (
            <div key={e.id} style={{ border: "1px solid #eee", padding: 12, borderRadius: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{e.title || "Без заголовка"}</div>
                  <div style={{ fontSize: 12, color: "#666" }}>{new Date(e.createdAt).toLocaleString()}</div>
                </div>
                <div>
                  <button onClick={() => remove(e.id)} style={{ marginLeft: 8 }}>Удалить</button>
                </div>
              </div>
              <div style={{ marginTop: 8, whiteSpace: "pre-wrap" }}>{e.body}</div>
              {e.mood && <div style={{ marginTop: 8, fontSize: 13, color: "#333" }}>Настроение: {e.mood}</div>}
            </div>
          ))}
        </div>
      </section>

      <div style={{ marginTop: 18 }}>
        <Link href="/"><button>← Назад</button></Link>
      </div>
    </main>
  );
}
