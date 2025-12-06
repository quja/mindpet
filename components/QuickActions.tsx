// components/QuickActions.tsx
"use client";

import Link from "next/link";
import React from "react";

export default function QuickActions() {
  return (
    <div className="flex flex-col gap-3 mt-4" style={{ display: "flex", flexDirection: "column" }}>
      <Link href="/ai" style={{ textDecoration: "none" }}>
        <button style={{
          width: "100%",
          padding: "10px 12px",
          borderRadius: 10,
          border: "none",
          background: "#2563eb",
          color: "#fff",
          cursor: "pointer",
          fontWeight: 600
        }}>
          Спросить нейросеть
        </button>
      </Link>

      <Link href="/anamnesis" style={{ textDecoration: "none" }}>
        <button style={{
          width: "100%",
          padding: "10px 12px",
          borderRadius: 10,
          border: "1px solid rgba(0,0,0,0.06)",
          background: "#fff",
          color: "#111827",
          cursor: "pointer",
          fontWeight: 600
        }}>
          Создать анамнез
        </button>
      </Link>

      <Link href="/diary" style={{ textDecoration: "none" }}>
        <button style={{
          width: "100%",
          padding: "10px 12px",
          borderRadius: 10,
          border: "1px solid rgba(0,0,0,0.06)",
          background: "#fff",
          color: "#111827",
          cursor: "pointer",
          fontWeight: 600
        }}>
          Дневник
        </button>
      </Link>

      <Link href="/tests" style={{ textDecoration: "none" }}>
        <button style={{
          width: "100%",
          padding: "10px 12px",
          borderRadius: 10,
          border: "1px solid rgba(0,0,0,0.06)",
          background: "#fff",
          color: "#111827",
          cursor: "pointer",
          fontWeight: 600
        }}>
          Пройти тесты
        </button>
      </Link>
    </div>
  );
}
