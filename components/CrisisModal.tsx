'use client'
import React, { useState } from 'react'

const HOTLINES = [
  { region: 'RU', number: '8-800-2000-122', label: 'Служба доверия (RU)' },
  { region: 'US', number: '+1-800-273-8255', label: 'National Suicide Prevention Lifeline (US)' }
]

export default function CrisisModal() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button onClick={() => setOpen(true)} className="fixed bottom-4 right-4 bg-red-500 text-white p-3 rounded-full">Crisis</button>
      {open && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white p-4 rounded w-96">
            <h3 className="font-bold">Если вы в опасности</h3>
            <p className="text-sm mt-2">Пожалуйста, свяжитесь с одной из линий поддержки:</p>
            <ul className="mt-2">
              {HOTLINES.map(h => (
                <li key={h.number} className="mt-1">
                  <a href={`tel:${h.number}`} className="text-blue-600">{h.label}: {h.number}</a>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setOpen(false)} className="px-3 py-1">Закрыть</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
