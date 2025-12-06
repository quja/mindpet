export const PHQ_QUESTIONS = [
  "Маленький интерес или удовольствие от дела?",
  "Чувство подавленности, печали или безнадежности?",
  "Проблемы со сном или слишком много сна?",
  "Усталость или снижение энергии?",
  "Потеря аппетита или переедание?",
  "Плохая самооценка или чувство неудачи?",
  "Проблемы с концентрацией внимания?",
  "Замедленные действия или беспокойство?",
  "Мысли, что лучше было бы умереть или о причинении себе вреда?"
]

/**
 * answers: array of numbers 0..3
 */
export function scorePHQ(answers: number[]) {
  if (!Array.isArray(answers)) throw new Error('answers must be array')
  const s = answers.slice(0, PHQ_QUESTIONS.length).reduce((a, b) => a + (Number(b) || 0), 0)
  return s
}
