'use client'
import React, { useState } from 'react'
import { scorePHQ, PHQ_QUESTIONS } from '../utils/phq'
import { scoreGAD, GAD_QUESTIONS } from '../utils/gad'
import { saveState } from '../lib/localStore'
import { addXPForAction } from '../lib/xp'

function Question({ q, idx, value, onChange }: any) {
  return (
    <div className="mb-2">
      <div className="text-sm">{idx + 1}. {q}</div>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 p-1 border rounded">
        <option value={0}>0 — Не было</option>
        <option value={1}>1 — Несколько дней</option>
        <option value={2}>2 — Более половины дней</option>
        <option value={3}>3 — Почти каждый день</option>
      </select>
    </div>
  )
}

export default function Tests() {
  const [phqAnswers, setPhqAnswers] = useState<number[]>(Array(PHQ_QUESTIONS.length).fill(0))
  const [gadAnswers, setGadAnswers] = useState<number[]>(Array(GAD_QUESTIONS.length).fill(0))

  async function submitPHQ() {
    const score = scorePHQ(phqAnswers)
    await saveState('last_phq', { score, date: new Date().toISOString(), answers: phqAnswers })
    await addXPForAction(5)
    alert('PHQ-9: ' + score)
  }

  async function submitGAD() {
    const score = scoreGAD(gadAnswers)
    await saveState('last_gad', { score, date: new Date().toISOString(), answers: gadAnswers })
    await addXPForAction(5)
    alert('GAD-7: ' + score)
  }

  return (
    <div className="p-4 bg-white rounded shadow-sm space-y-4">
      <div>
        <h3 className="font-medium">PHQ-9</h3>
        {PHQ_QUESTIONS.map((q, i) => (
          <Question key={i} q={q} idx={i} value={phqAnswers[i]} onChange={(v: number) => { const a = [...phqAnswers]; a[i] = v; setPhqAnswers(a) }} />
        ))}
        <button className="px-3 py-2 bg-brand-500 text-white rounded" onClick={submitPHQ}>Отправить PHQ-9</button>
      </div>

      <div>
        <h3 className="font-medium">GAD-7</h3>
        {GAD_QUESTIONS.map((q, i) => (
          <Question key={i} q={q} idx={i} value={gadAnswers[i]} onChange={(v: number) => { const a = [...gadAnswers]; a[i] = v; setGadAnswers(a) }} />
        ))}
        <button className="px-3 py-2 bg-brand-500 text-white rounded" onClick={submitGAD}>Отправить GAD-7</button>
      </div>
    </div>
  )
}
