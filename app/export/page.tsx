"use client";

import React, { useRef, useState, useEffect } from "react";
import localforage from "localforage";
import { toPng } from "html-to-image";

// относительные импорты к root/lib
import { exportEncrypted, importEncrypted } from "../../lib/localStore";

export default function ExportPage() {
  const [pet, setPet] = useState<any | null>(null);
  const [entries, setEntries] = useState<any[]>([]);
  const elRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(false);

  // encrypted import/export UI state
  const [encPassword, setEncPassword] = useState("");
  const [importPassword, setImportPassword] = useState("");
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const importFileRef = useRef<HTMLInputElement | null>(null);
  const [doingEncExport, setDoingEncExport] = useState(false);
  const [doingImport, setDoingImport] = useState(false);

  useEffect(() => {
    (async () => {
      const p = await localforage.getItem("mindpet_current_pet");
      const e = (await localforage.getItem<any[]>("mindpet_entries")) ?? [];
      setPet(p);
      setEntries(e);
    })();
  }, []);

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
      try {
        const jsPDF = (await import("jspdf")).default;
        const doc = new jsPDF({ orientation: "portrait", unit: "px", format: [elRef.current.clientWidth, elRef.current.clientHeight] });
        doc.addImage(dataUrl, "PNG", 0, 0, elRef.current.clientWidth, elRef.current.clientHeight);
        doc.save("mindpet_export.pdf");
      } catch (e) {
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

  // ========== Encrypted export/import ==========

  // Export encrypted backup and download as file
  const handleExportEncrypted = async () => {
    if (!encPassword || encPassword.length < 4) {
      alert("Введите пароль для шифрования (минимум 4 символа).");
      return;
    }
    setDoingEncExport(true);
    try {
      const encrypted = await exportEncrypted(encPassword);
      const blob = new Blob([encrypted], { type: "application/json" });
      const fileName = `mindpet_backup_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.mpet.enc`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      alert("Зашифрованная резервная копия создана и скачана.");
    } catch (e) {
      console.error("exportEncrypted error", e);
      alert("Ошибка при создании зашифрованной копии.");
    } finally {
      setDoingEncExport(false);
      setEncPassword("");
    }
  };

  // Prepare file selection for import
  const onSelectImportFile = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const f = ev.target.files?.[0] ?? null;
    setImportFileName(f?.name ?? null);
  };

  // Read uploaded encrypted file and import
  const handleImportEncrypted = async () => {
    const input = importFileRef.current;
    if (!input || !input.files || input.files.length === 0) {
      alert("Выберите файл для импорта.");
      return;
    }
    if (!importPassword || importPassword.length < 4) {
      alert("Введите пароль для расшифровки (минимум 4 символа).");
      return;
    }
    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = async () => {
      const text = String(reader.result ?? "");
      setDoingImport(true);
      try {
        const ok = await importEncrypted(text, importPassword);
        if (ok) {
          alert("Резервная копия успешно импортирована. Перезагрузите страницу для обновления данных.");
          // optionally refresh local state
          const p = await localforage.getItem("mindpet_current_pet");
          const e = (await localforage.getItem<any[]>("mindpet_entries")) ?? [];
          setPet(p);
          setEntries(e);
        } else {
          alert("Не удалось импортировать данные. Проверьте пароль и файл.");
        }
      } catch (err) {
        console.error("importEncrypted error", err);
        alert("Ошибка при импорте: неверный пароль или повреждённый файл.");
      } finally {
        setDoingImport(false);
        setImportPassword("");
        if (importFileRef.current) {
          importFileRef.current.value = "";
          setImportFileName(null);
        }
      }
    };
    reader.onerror = (e) => {
      console.error("file read error", e);
      alert("Не удалось прочитать файл.");
    };
    reader.readAsText(file);
  };

  return (
    <main style={{ padding: 24 }}>
      <h1>Экспорт / Бэкап</h1>

      <div style={{ marginTop: 12, marginBottom: 12 }}>
        <button onClick={downloadPNG} disabled={loading} style={{ marginRight: 8 }}>
          {loading ? "Генерируем..." : "Скачать PNG"}
        </button>
        <button onClick={downloadPDF} disabled={loading} style={{ marginRight: 8 }}>
          {loading ? "Генерируем..." : "Скачать PDF"}
        </button>
      </div>

      <div style={{ border: "1px solid #eee", padding: 12, borderRadius: 8, background: "#fff", maxWidth: 900 }}>
        <div ref={elRef as any} style={{ padding: 12, width: 800, background: "#fff", color: "#000" }}>
          <h2>MindPet Report</h2>
          {pet ? (
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <img src={pet.image} alt="pet" style={{ width: 120, height: 120, objectFit: "contain", background: "transparent" }} />
              <div>
                <div style={{ fontWeight: 700 }}>{pet.pet?.species}</div>
                <div>Цвет: {pet.pet?.color}</div>
                <div>Характер: {pet.pet?.personality}</div>
                <div style={{ marginTop: 6, fontSize: 12, color: "#666" }}>Сгенерировано: {pet.createdAt ? new Date(pet.createdAt).toLocaleString() : "—"}</div>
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

      <div style={{ marginTop: 18 }}>
        <h2>Шифрованный бэкап (пароль)</h2>
        <div style={{ display: "grid", gap: 8, maxWidth: 640 }}>
          <div>
            <label style={{ display: "block", marginBottom: 6 }}>Пароль для экспорта (min 4 символа)</label>
            <input type="password" value={encPassword} onChange={(e) => setEncPassword(e.target.value)} style={{ padding: 8, width: "100%" }} />
            <div style={{ marginTop: 8 }}>
              <button onClick={handleExportEncrypted} disabled={doingEncExport} style={{ padding: "8px 12px" }}>
                {doingEncExport ? "Шифруем..." : "Export Encrypted (скачать .mpet.enc)"}
              </button>
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <label style={{ display: "block", marginBottom: 6 }}>Импорт зашифрованного файла</label>
            <input ref={importFileRef as any} type="file" accept=".enc,.json,.mpet.enc,application/json" onChange={onSelectImportFile} />
            <div style={{ marginTop: 8 }}>
              <input
                type="password"
                placeholder="Пароль для расшифровки"
                value={importPassword}
                onChange={(e) => setImportPassword(e.target.value)}
                style={{ padding: 8, width: "100%", marginBottom: 8 }}
              />
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={handleImportEncrypted} disabled={doingImport || !importFileName} style={{ padding: "8px 12px" }}>
                  {doingImport ? "Импортируем..." : "Import Encrypted"}
                </button>
                <div style={{ alignSelf: "center", color: "#666" }}>{importFileName ?? "Файл не выбран"}</div>
              </div>
            </div>
            <div style={{ marginTop: 6, fontSize: 12, color: "#666" }}>
              Импорт перезапишет существующие ключи в local storage/localforage.
            </div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 12 }}>
        <a href="/">← Назад</a>
      </div>
    </main>
  );
}
