// app/export/page.tsx
"use client";

import React, { useRef, useState, useEffect } from "react";
import { loadState, exportAll /*, importAll */ } from "../../lib/localStore";
import { toPng } from "html-to-image";

export default function ExportPage() {
  const [pet, setPet] = useState<any | null>(null);
  const [entries, setEntries] = useState<any[]>([]);
  const elRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const p = await loadState("mindpet_current_pet");
      const e = (await loadState<any[]>("mindpet_entries")) ?? [];
      setPet(p);
      setEntries(e);
    })();
  }, []);

  async function handleExportJSON() {
    try {
      setLoading(true);
      const json = await exportAll();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "mindpet-backup.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("export error", e);
      alert("Ошибка при экспорте");
    } finally {
      setLoading(false);
    }
  }

  async function handleImportFile(ev: React.ChangeEvent<HTMLInputElement>) {
    const f = ev.target.files?.[0];
    if (!f) return;
    try {
      const txt = await f.text();
      const parsed = JSON.parse(txt);
      // Using importAll would be preferable; for now we try to detect and write keys manually via importAll in lib
      // If importAll is present you can call importAll(parsed) instead.
      // For safety, we prefer importAll (but avoid changing semantics here).
      const ok = await (async () => {
        try {
          // try to call importAll if available
          // (we deliberately resolve using a dynamic import to avoid TS warnings; but lib already exports importAll)
          // @ts-ignore
          const { importAll } = await import("../../lib/localStore");
          return await importAll(parsed);
        } catch (ex) {
          console.warn("importAll not available or failed", ex);
          return false;
        }
      })();

      if (ok) {
        alert("Импорт завершён. Перезагрузите страницу для применения изменений.");
      } else {
        alert("Файл не распознан или повреждён.");
      }
    } catch (e) {
      console.error("import error", e);
      alert("Ошибка при импорте");
    }
  }

  const downloadPNG = async () => {
    if (!elRef.current) return alert("Контент не готов.");
    setLoading(true);
    try {
      const dataUrl = await toPng(elRef.current, { cacheBust: true });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = "mindpet_export.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e) {
      console.error(e);
      alert("Ошибка генерации PNG.");
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = async () => {
    if (!elRef.current) return alert("Контент не готов.");
    setLoading(true);
    try {
      const dataUrl = await toPng(elRef.current, { cacheBust: true });
      // динамически импортируем jsPDF (если установлен)
      try {
        const jsPDF = (await import("jspdf")).default;
        const doc = new jsPDF({ orientation: "portrait", unit: "px", format: [elRef.current.clientWidth, elRef.current.clientHeight] });
        doc.addImage(dataUrl, "PNG", 0, 0, elRef.current.clientWidth, elRef.current.clientHeight);
        doc.save("mindpet_export.pdf");
      } catch (e) {
        // если jsPDF не установлен — скачать PNG и подсказать
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = "mindpet_export.png";
        document.body.appendChild(a);
        a.click();
        a.remove();
        alert("jsPDF не установлен — сохранён PNG. Для PDF установите пакет jspdf.");
      }
    } catch (e) {
      console.error(e);
      alert("Ошибка создания PDF.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ padding: 24 }}>
      <h1>Экспорт</h1>

      <div style={{ marginTop: 12, marginBottom: 12 }}>
        <button onClick={handleExportJSON} disabled={loading}>{loading ? "Экспорт..." : "Экспортировать JSON"}</button>
        <button onClick={downloadPNG} disabled={loading} style={{ marginLeft: 8 }}>{loading ? "Генерируем..." : "Скачать PNG"}</button>
        <button onClick={downloadPDF} style={{ marginLeft: 8 }} disabled={loading}>{loading ? "Генерируем..." : "Скачать PDF"}</button>
      </div>

      <div style={{ border: "1px solid #eee", padding: 12, borderRadius: 8, background: "#fff" }}>
        <div ref={elRef as any} style={{ padding: 12, width: 800, background: "#fff", color: "#000" }}>
          <h2>MindPet Report</h2>
          {pet ? (
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <img src={pet.image} alt="pet" style={{ width: 120, height: 120, objectFit: "contain", background: "transparent" }} />
              <div>
                <div style={{ fontWeight: 700 }}>{pet.pet?.species}</div>
                <div>Цвет: {pet.pet?.color}</div>
                <div>Характер: {pet.pet?.personality}</div>
                <div style={{ marginTop: 6, fontSize: 12, color: "#666" }}>Сгенерировано: {new Date(pet.createdAt).toLocaleString()}</div>
              </div>
            </div>
          ) : (
            <div>Питомец не найден.</div>
          )}

          <div style={{ marginTop: 16 }}>
            <h3>Последние заметки</h3>
            {entries.length === 0 && <div>Записей нет.</div>}
            {entries.slice(0, 10).map((en, i) => (
              <div key={i} style={{ marginBottom: 8, borderTop: "1px dashed #eee", paddingTop: 8 }}>
                <div style={{ fontSize: 12, color: "#666" }}>{new Date(en.createdAt).toLocaleString()}</div>
                <div style={{ fontWeight: 600 }}>{en.title ?? "Без заголовка"}</div>
                <div style={{ whiteSpace: "pre-wrap" }}>{en.body}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 12 }}>
        <a href="/">← Назад</a>
      </div>
    </main>
  );
}
