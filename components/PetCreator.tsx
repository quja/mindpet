"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { saveState } from "../lib/localStore";

export interface Pet {
  species: string;
  color: string;
  personality: string;
  name?: string;
  imageUrl?: string | null;
  xp?: number;
  visits?: number;
  createdAt?: string;
  lastVisit?: string | null;
}

export default function PetCreator({ initialPet }: { initialPet?: Pet }) {
  const router = useRouter();

  const [pet, setPet] = useState<Pet>(
    initialPet ?? { species: "", color: "", personality: "", name: "", imageUrl: null, xp: 0, visits: 0 }
  );
  const [promptExtra, setPromptExtra] = useState<string>("");
  const [loadingGen, setLoadingGen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [nameCandidates, setNameCandidates] = useState<string[]>([]);
  const [generatingName, setGeneratingName] = useState(false);

  useEffect(() => {
    if (initialPet) setPet((p) => ({ ...p, ...initialPet }));
  }, [initialPet]);

  function buildPrompt() {
    const base = `Cute stylized mascot character, flat vector/cartoon style, simple shapes, friendly expressive face. Transparent background. PNG.`;
    const parts = [
      pet.species ? `Species: ${pet.species}.` : "",
      pet.color ? `Primary color: ${pet.color}.` : "",
      pet.personality ? `Personality: ${pet.personality}.` : "",
      promptExtra ? `Additional details: ${promptExtra}.` : "",
    ]
      .filter(Boolean)
      .join(" ");
    return `${base} ${parts}`.trim();
  }

  async function handleGenerateImage() {
    setError(null);
    if (!pet.species.trim()) {
      setError("Заполните вид питомца (species).");
      return;
    }
    setLoadingGen(true);
    try {
      const finalPrompt = buildPrompt();
      const res = await fetch("/api/generateImage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: finalPrompt,
          width: 512,
          height: 512,
          mimeType: "image/png",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Ошибка генерации изображения");
        setLoadingGen(false);
        return;
      }

      if (data.dataUrl) {
        setPet((p) => ({ ...p!, imageUrl: data.dataUrl }));
      } else if (data.url) {
        setPet((p) => ({ ...p!, imageUrl: data.url }));
      } else if (data.taskId) {
        const taskId = data.taskId;
        let done = false;
        for (let i = 0; i < 30 && !done; i++) {
          await new Promise((r) => setTimeout(r, 1200));
          const poll = await fetch(`/api/generateImage?id=${encodeURIComponent(taskId)}`);
          const pj = await poll.json();
          if (pj?.status === "done" && (pj.dataUrl || pj.url)) {
            setPet((p) => ({ ...p!, imageUrl: pj.dataUrl ?? pj.url }));
            done = true;
            break;
          }
        }
        if (!done) setError("Генерация не завершилась вовремя.");
      } else {
        setError("Неожиданный ответ от сервера при генерации изображения.");
      }
    } catch (e: any) {
      setError(String(e?.message ?? e));
    } finally {
      setLoadingGen(false);
    }
  }

  async function handleSavePet() {
    if (!pet.species?.trim()) {
      setError("Введите вид питомца");
      return;
    }
    const toSave: Pet = {
      ...pet,
      name: pet.name && pet.name.trim() ? pet.name.trim() : pet.species,
      xp: pet.xp ?? 0,
      visits: pet.visits ?? 0,
      createdAt: pet.createdAt ?? new Date().toISOString(),
      lastVisit: new Date().toISOString(),
    };

    try {
      // <-- unified storage API (replaces direct localforage.setItem)
      await saveState("pet", toSave);
      router.push("/");
    } catch (e) {
      setError("Ошибка сохранения питомца");
      console.warn("save pet error", e);
    }
  }

  // ---- Name generation helpers ----
  function titleCase(s: string) {
    return s
      .split(" ")
      .map((w) => (w.length === 0 ? "" : w[0].toUpperCase() + w.slice(1).toLowerCase()))
      .join(" ");
  }

  function sanitizeCandidate(raw: string) {
    let s = raw.trim();

    // remove common language labels
    if (/^(rus|ru|русск|русский|русские|russian|english|eng|англ|english:)/i.test(s)) return null;

    // remove odd JSON-like fragments
    if (/["{}[\]]/.test(s)) return null;

    // remove trailing punctuation like dots, bullets
    s = s.replace(/^[\-\.\•\s]+/, "").replace(/[\.\•\s]+$/, "").trim();

    // deny strings containing colons / slashes (likely labels)
    if (/[:\/\\]/.test(s)) return null;

    // if contains both Cyrillic and Latin, keep but prefer cleaning
    // allow letters, spaces, hyphen, apostrophe
    const allowed = /^[A-Za-zА-Яа-яЁё'`\- ]{2,20}$/;
    if (!allowed.test(s)) return null;

    // collapse multiple spaces
    s = s.replace(/\s+/g, " ");

    // title case for Latin and Cyrillic words
    s = titleCase(s);

    return s;
  }

  async function generateNames() {
    if (!pet.species?.trim()) {
      setError("Укажите вид питомца, чтобы генерировать имя");
      return;
    }
    setGeneratingName(true);
    setError(null);
    setNameCandidates([]);

    try {
      const system = `Ты помощник, который генерирует короткие ласковые имена для маскотов. Отвечай сначала русскими именами, затем английскими или просто верни набор имён. Дай по ~6 вариантов на русском и по ~6 на английском. Выводи только список имён — без объяснений.`;
      const user = `Придумай короткие имена/прозвища для питомца вида "${pet.species}". Дай русские и английские варианты (по 6 каждого) в одном ответе. Только имена, разделённые переводами строки или запятыми.`;

      const body = {
        messages: [
          { role: "system", text: system },
          { role: "user", text: user },
        ],
        temperature: 0.8,
        maxTokens: 200,
      };

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      // robust extraction of text
      let textOut: string | undefined = undefined;
      if (typeof data === "string") textOut = data;
      if (!textOut && typeof data.text === "string") textOut = data.text;
      if (!textOut && typeof data.output === "string") textOut = data.output;
      if (!textOut && data?.choices && Array.isArray(data.choices)) {
        textOut = data.choices.map((c: any) => c.text || c.message?.content || "").join("\n");
      }
      if (!textOut) {
        try {
          const raw = JSON.stringify(data);
          // try to locate "text":"..."
          const m = raw.match(/"text"\s*:\s*"([\s\S]*?)"(,|\})/);
          textOut = m?.[1] ?? raw;
        } catch {
          textOut = String(data ?? "");
        }
      }

      let norm = textOut.replace(/\u2022/g, "\n").replace(/\r\n/g, "\n").replace(/\r/g, "\n");

      // If the assistant included headers like "Русский:" or "English:", remove them
      norm = norm.replace(/^[\s-]*русск.*:\s*/i, "");
      norm = norm.replace(/^[\s-]*english.*:\s*/im, "");

      // split by lines/commas/semicolons/dashes
      const rawPieces = norm.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);

      const cleaned: string[] = [];
      for (const r of rawPieces) {
        const c = sanitizeCandidate(r);
        if (c && !cleaned.some((x) => x.toLowerCase() === c.toLowerCase())) cleaned.push(c);
      }

      // If still empty, fallback simple heuristics
      if (cleaned.length === 0) {
        const base = pet.species ? pet.species.replace(/[^A-Za-zА-Яа-яЁё]/g, "") : "Pet";
        cleaned.push(titleCase(base + "ик"), titleCase(base + "ка"), titleCase(base + "y"), "Buddy");
      }

      setNameCandidates(cleaned.slice(0, 12));
    } catch (e: any) {
      console.warn("generateNames error", e);
      setError("Ошибка при генерации имён: " + (e?.message ?? String(e)));
    } finally {
      setGeneratingName(false);
    }
  }

  function pickCandidate(name: string) {
    setPet((p) => ({ ...p!, name }));
    setNameCandidates([]);
  }

  function onNameChange(v: string) {
    setPet((p) => ({ ...p!, name: v }));
  }

  return (
    <div style={{ padding: 20, maxWidth: 840, margin: "0 auto", boxSizing: "border-box" }}>
      <h2 style={{ marginBottom: 12 }}>Создать питомца</h2>

      <div style={{ display: "grid", gap: 10 }}>
        <input
          placeholder="Вид питомца (напр. кот, сова, ежик)"
          value={pet.species}
          onChange={(e) => setPet({ ...pet, species: e.target.value })}
          style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
        />

        <input
          placeholder="Цвет (например, orange, teal, #FFB6C1)"
          value={pet.color}
          onChange={(e) => setPet({ ...pet, color: e.target.value })}
          style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
        />

        <input
          placeholder="Характер (например, дружелюбный, стеснительный)"
          value={pet.personality}
          onChange={(e) => setPet({ ...pet, personality: e.target.value })}
          style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
        />

        <textarea
          placeholder="Дополнительные детали для генерации изображения (необязательно)"
          value={promptExtra}
          onChange={(e) => setPromptExtra(e.target.value)}
          style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb", minHeight: 80 }}
        />

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            placeholder="Имя питомца (необязательно)"
            value={pet.name ?? ""}
            onChange={(e) => onNameChange(e.target.value)}
            style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb", flex: 1 }}
          />
          <button
            onClick={generateNames}
            disabled={generatingName}
            style={{ padding: "10px 14px", borderRadius: 8, background: "#2563eb", color: "#fff", border: "none", cursor: "pointer" }}
          >
            {generatingName ? "Генерируем..." : "Сгенерировать имя"}
          </button>
        </div>

        {nameCandidates.length > 0 && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
            {nameCandidates.map((n) => (
              <button
                key={n}
                onClick={() => pickCandidate(n)}
                style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" }}
              >
                {n}
              </button>
            ))}
          </div>
        )}

        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={handleGenerateImage}
            disabled={loadingGen}
            style={{ padding: "10px 14px", borderRadius: 8, background: "#10b981", color: "#fff", border: "none", cursor: "pointer" }}
          >
            {loadingGen ? "Генерируем..." : "Сгенерировать изображение"}
          </button>

          <button
            onClick={() => {
              setPet({ species: "", color: "", personality: "", name: "", imageUrl: null, xp: 0, visits: 0 });
              setPromptExtra("");
              setNameCandidates([]);
              setError(null);
            }}
            style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" }}
          >
            Сбросить форму
          </button>
        </div>

        {error && <div style={{ color: "red", marginTop: 8 }}>{error}</div>}
      </div>

      <div style={{ marginTop: 18 }}>
        <h3 style={{ marginBottom: 8 }}>Превью</h3>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ width: 220, height: 220, borderRadius: 20, overflow: "hidden", background: "transparent", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #e6e9ef" }}>
            {pet.imageUrl ? <img src={pet.imageUrl} alt="pet" style={{ maxWidth: "100%", maxHeight: "100%", display: "block" }} /> : <div style={{ color: "#6b7280" }}>Изображение отсутствует</div>}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontWeight: 700 }}>{pet.name ?? "Без имени"}</div>
            <div style={{ color: "#6b7280" }}>{pet.species} · {pet.personality}</div>

            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={handleSavePet} style={{ padding: "10px 14px", borderRadius: 8, background: "#0ea5a0", color: "#fff", border: "none", cursor: "pointer" }}>
                Сохранить питомца
              </button>
              <button onClick={() => router.push("/")} style={{ padding: "10px 14px", borderRadius: 8, background: "#f3f4f6", border: "none", cursor: "pointer" }}>
                Отмена
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
