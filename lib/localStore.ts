// lib/localStore.ts
import localforage from 'localforage'

const store = localforage.createInstance({ name: 'mindpet' })

export async function saveState(key: string, value: any): Promise<boolean> {
  try {
    await store.setItem(key, value)
    return true
  } catch (e) {
    console.error('saveState error', e)
    return false
  }
}

export async function loadState<T = any>(key: string): Promise<T | null> {
  try {
    const v = await store.getItem<T>(key)
    return v ?? null
  } catch (e) {
    console.error('loadState error', e)
    return null
  }
}

export async function removeState(key: string): Promise<boolean> {
  try {
    await store.removeItem(key)
    return true
  } catch (e) {
    console.error('removeState error', e)
    return false
  }
}

/**
 * Export all data from our store (useful for backup).
 * Returns a JSON string.
 */
export async function exportAll(): Promise<string> {
  try {
    const data: Record<string, any> = {}
    const keys = await store.keys()
    for (const k of keys) {
      data[k] = await store.getItem(k)
    }
    return JSON.stringify({ version: 1, data })
  } catch (e) {
    console.error('exportAll error', e)
    throw e
  }
}

/**
 * Import data (overwrites keys from provided object).
 * Accepts object { version?: number, data: { key: value } }
 */
export async function importAll(payload: any): Promise<boolean> {
  try {
    if (!payload || typeof payload !== 'object') return false
    const data = payload.data ?? payload
    for (const k of Object.keys(data)) {
      await store.setItem(k, data[k])
    }
    return true
  } catch (e) {
    console.error('importAll error', e)
    return false
  }
}

/**
 * Clear the whole instance (used by Reset Cache)
 */
export async function clearAll(): Promise<boolean> {
  try {
    await store.clear()
    return true
  } catch (e) {
    console.error('clearAll error', e)
    return false
  }
}

export function getLocalFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1'
  } catch (e) {
    console.warn('getLocalFlag error', e)
    return false
  }
}

export function setLocalFlag(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, value ? '1' : '0')
  } catch (e) {
    console.warn('setLocalFlag error', e)
  }
}

export default store
