export const GAD_QUESTIONS = [
  "Чувство нервозности, тревоги или напряжения?",
  "Не можете остановить или контролировать беспокойство?",
  "Беспокойство о разных вещах?",
  "Трудности расслабиться?",
  "Беспокойство мешает спать?",
  "Раздражительность?",
  "Тревога мешает нормальной деятельности?"
]

export function scoreGAD(answers: number[]) {
  if (!Array.isArray(answers)) throw new Error('answers must be array')
  const s = answers.slice(0, GAD_QUESTIONS.length).reduce((a, b) => a + (Number(b) || 0), 0)
  return s
}
