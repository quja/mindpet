'use client'
import React from 'react'

export default function OnboardingModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
      <div className="bg-white p-6 rounded w-[520px]">
        <h2 className="text-xl font-bold">Добро пожаловать в MindPet</h2>
        <p className="mt-2 text-sm">Создавайте записи, проходите тесты и заботьтесь о питомце. Приложение работает офлайн.</p>
        <ul className="mt-3 text-sm space-y-1">
          <li>Создайте питомца</li>
          <li>Запишите первую заметку</li>
          <li>Пройдите PHQ-9 или GAD-7</li>
          <li>Экспортируйте PDF или .mindpet</li>
        </ul>
        <div className="mt-4 flex justify-end">
          <button onClick={onClose} className="px-3 py-2 bg-brand-500 text-white rounded">Понятно</button>
        </div>
      </div>
    </div>
  )
}
