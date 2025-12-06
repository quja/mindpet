import { loadState, saveState } from './localStore'

export async function addXPForAction(amount: number) {
  const pet = (await loadState('pet')) as any
  if (!pet) return
  const updated = { ...pet, xp: (pet.xp || 0) + amount }
  await saveState('pet', updated)
}
