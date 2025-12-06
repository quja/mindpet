// lib/localStore.ts
import localforage from "localforage";
import { encryptJson, decryptJson } from "./crypto";

const store = localforage.createInstance({ name: "mindpet" });

export async function saveState(key: string, value: any): Promise<boolean> {
  try {
    await store.setItem(key, value);
    return true;
  } catch (e) {
    console.error("saveState error", e);
    return false;
  }
}

export async function loadState<T = any>(key: string): Promise<T | null> {
  try {
    const v = await store.getItem<T>(key);
    return v ?? null;
  } catch (e) {
    console.error("loadState error", e);
    return null;
  }
}

export async function removeState(key: string): Promise<boolean> {
  try {
    await store.removeItem(key);
    return true;
  } catch (e) {
    console.error("removeState error", e);
    return false;
  }
}

/**
 * Export all data from our store (useful for backup).
 * Returns a JSON string.
 */
export async function exportAll(): Promise<string> {
  try {
    const data: Record<string, any> = {};
    const keys = await store.keys();
    for (const k of keys) {
      data[k] = await store.getItem(k);
    }
    return JSON.stringify({ version: 1, data });
  } catch (e) {
    console.error("exportAll error", e);
    throw e;
  }
}

/**
 * Import data (overwrites keys from provided object).
 * Accepts object { version?: number, data: { key: value } } OR plain { key: value }
 */
export async function importAll(payload: any): Promise<boolean> {
  try {
    if (!payload || typeof payload !== "object") return false;
    const data = payload.data ?? payload;
    for (const k of Object.keys(data)) {
      await store.setItem(k, data[k]);
    }
    return true;
  } catch (e) {
    console.error("importAll error", e);
    return false;
  }
}

/* Local flags stored in localStorage (small helpers) */
export function getLocalFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch (e) {
    console.warn("getLocalFlag error", e);
    return false;
  }
}

export function setLocalFlag(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, value ? "1" : "0");
  } catch (e) {
    console.warn("setLocalFlag error", e);
  }
}

/**
 * Encrypt exported JSON using password and return the encrypted JSON string.
 * (This uses lib/crypto.ts PBKDF2 + AES-GCM)
 */
export async function exportEncrypted(password: string): Promise<string> {
  if (!password || password.length < 4) throw new Error("Password too short (min 4 characters)");
  const raw = await exportAll();
  const encrypted = await encryptJson(raw, password);
  return encrypted;
}

/**
 * Import encrypted backup previously created by exportEncrypted.
 * Decrypts with password, parses JSON and imports keys.
 */
export async function importEncrypted(encryptedPayload: string, password: string): Promise<boolean> {
  try {
    const decrypted = await decryptJson(encryptedPayload, password);
    const parsed = JSON.parse(decrypted);
    return importAll(parsed);
  } catch (e) {
    console.error("importEncrypted error", e);
    return false;
  }
}

export default store;
