// lib/petXP.ts
import { loadState, saveState, removeState } from "./localStore";

/**
 * Simple XP system utilities.
 * - XP is stored under key "pet_xp" (number)
 * - We provide helpers to add XP with a reason, compute level from xp, and track daily visits
 */

const XP_KEY = "pet_xp";
const PET_KEY = "pet";
const VISITS_KEY = "pet_visits";

export async function getXp(): Promise<number> {
  try {
    const n = (await loadState<number>(XP_KEY)) ?? 0;
    return n;
  } catch {
    return 0;
  }
}

export async function setXp(x: number) {
  try {
    await saveState(XP_KEY, x);
  } catch (e) {
    // ignore
  }
}

export async function addXp(amount: number, reason?: string) {
  try {
    const cur = (await getXp()) ?? 0;
    const next = cur + Math.max(0, Math.floor(amount));
    await saveState(XP_KEY, next);

    // also store in pet entry if exists
    const pet = (await loadState<any>(PET_KEY)) || null;
    if (pet) {
      pet.xp = (pet.xp ?? 0) + Math.max(0, Math.floor(amount));
      await saveState(PET_KEY, pet);
    }
    return next;
  } catch (e) {
    console.warn("addXp error", e);
    return null;
  }
}

export function levelForXp(xp: number) {
  // simple level curve: level 1 at 0, level increases roughly every 100 xp,
  // but make higher levels cost more (progressive)
  let level = 1;
  let remaining = xp;
  let cost = 100;
  while (remaining >= cost) {
    remaining -= cost;
    level += 1;
    cost = Math.round(cost * 1.15); // gradually increasing cost
    if (level > 50) break;
  }
  const nextCost = cost;
  const progress = Math.min(1, xp / (level === 1 ? 100 : xp)); // fallback
  return { level, progress, nextCost };
}

export async function ensurePetStorage() {
  try {
    const p = await loadState(PET_KEY);
    if (!p) {
      await saveState(PET_KEY, null);
    }
  } catch (e) {
    // ignore
  }
}

/**
 * Track daily visit and award small XP once per day for opening the app.
 */
export async function recordVisitAndAward() {
  try {
    const key = VISITS_KEY;
    const raw = (await loadState<{ lastDate?: string; count?: number }>(key)) || {};
    const today = new Date().toISOString().slice(0, 10);
    if (raw.lastDate !== today) {
      raw.lastDate = today;
      raw.count = (raw.count || 0) + 1;
      await saveState(key, raw);
      // award XP for daily visit
      await addXp(10, "daily_visit");
      // increment pet visits field if pet exists
      const pet = (await loadState<any>(PET_KEY)) || null;
      if (pet) {
        pet.visits = (pet.visits ?? 0) + 1;
        pet.lastVisit = new Date().toISOString();
        await saveState(PET_KEY, pet);
      }
    }
  } catch (e) {
    // ignore
  }
}
