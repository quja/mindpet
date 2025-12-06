'use client'
import React, { useEffect, useState } from 'react'
import { loadState, saveState } from '../lib/localStore'
import { addXPForAction } from '../lib/xp'

export default function MoodEntry() {
  const [text, setText] = useState('')
  const [mood, setMood] = useState(3)
  const [saving, setSaving] = useState(false)

  async function save() {
    setSaving(true)
    try {
      const entries = ((await loadState('entries')) || []) as any[]
      const newEntry = { id: Date.now(), mood, text, createdAt: new Date().toISOString() }
      await saveState('entries', [newEntry, ...entries])
      await addXPForAction(2)
      alert('Сохранено')
      setText('')
      setMood(3)
    } catch (e) {
      console.error(e)
      alert('Ошибка при сохранении')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-4 bg-white rounded shadow-sm">
      <div className="mb-2">Как вы себя чувствуете? <span className="font-semibold">{mood}</span></div>
      <input type="range" min={1} max={5} value={mood} onChange={(e) => setMood(Number(e.target.value))} />
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Записать мысли..." className="w-full mt-2 p-2 border rounded" />
      <div className="flex gap-2 mt-2">
        <button className="px-3 py-2 bg-brand-500 text-white rounded" onClick={save} disabled={saving}>
          {saving ? 'Сохраняю...' : 'Сохранить'}
        </button>
      </div>
    </div>
  )
}
