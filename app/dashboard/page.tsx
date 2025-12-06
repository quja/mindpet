// app/dashboard/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { loadState } from "../../lib/localStore";
import Link from "next/link";

type SavedPetShape = {
  pet: { species?: string; color?: string; personality?: string };
  image: string;
  createdAt?: string;
};

export default function DashboardPage() {
  const [savedPet, setSavedPet] = useState<SavedPetShape | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const s = await loadState<SavedPetShape>("mindpet_current_pet");
        if (!mounted) return;
        setSavedPet(s ?? null);
      } catch (e) {
        console.error("failed to read pet:", e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <main style={{ padding: 24 }}>
      <h1>MindPet — Главное меню</h1>

      <section style={{ marginTop: 16 }}>
        <h2>Текущий питомец</h2>
        {loading ? (
          <div>Загрузка...</div>
        ) : savedPet ? (
          <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
            <img src={savedPet.image} alt="pet" style={{ width: 120, height: 120, objectFit: "contain", background: "transparent" }} />
            <div>
              <div><b>{savedPet.pet.species ?? "Без вида"}</b></div>
              <div>Цвет: {savedPet.pet.color ?? "-"}</div>
              <div>Характер: {savedPet.pet.personality ?? "-"}</div>
              <div style={{ marginTop: 8 }}>
                <Link href="/create"><button>Пересоздать/изменить питомца</button></Link>
              </div>
            </div>
          </div>
        ) : (
          <div>
            <div>Питомец не найден.</div>
            <div style={{ marginTop: 8 }}>
              <Link href="/create"><button>Создать питомца</button></Link>
            </div>
          </div>
        )}
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Быстрые действия</h2>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
          <Link href="/diary"><button>Записать заметку</button></Link>
          <Link href="/tests/phq9"><button>Пройти PHQ-9</button></Link>
          <Link href="/tests/gad7"><button>Пройти GAD-7</button></Link>
          <Link href="/ai"><button>Спросить нейросеть (чат/summary)</button></Link>
          <Link href="/export"><button>Скачать PDF / PNG</button></Link>
        </div>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Информация</h2>
        <p>Это основное рабочее пространство: здесь пользователь записывает симптомы, запускает тесты и получает summary.</p>
      </section>
    </main>
  );
}
