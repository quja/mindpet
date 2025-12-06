// lib/crypto.ts
// Client + Node (Web Crypto) helper for password-based encryption of JSON payloads.
// Uses PBKDF2 -> AES-GCM. Output is a JSON string:
// { version: 1, salt: "<base64>", iv: "<base64>", data: "<base64>" }

const subtle: SubtleCrypto = (() => {
  // Prefer Web Crypto on platform (Node 18+ exposes globalThis.crypto.subtle)
  if (typeof globalThis !== "undefined" && (globalThis as any).crypto && (globalThis as any).crypto.subtle) {
    return (globalThis as any).crypto.subtle;
  }
  // Fallback attempt for older Node via require('crypto').webcrypto.subtle
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const nodeCrypto = require("crypto");
    if (nodeCrypto && nodeCrypto.webcrypto && nodeCrypto.webcrypto.subtle) {
      return nodeCrypto.webcrypto.subtle;
    }
  } catch {}
  throw new Error("Web Crypto API not available in this environment");
})();

function isNodeEnv() {
  return typeof process !== "undefined" && !!process.versions && !!process.versions.node;
}

function randBytes(len: number): Uint8Array {
  if (typeof (globalThis as any).crypto?.getRandomValues === "function") {
    return (globalThis as any).crypto.getRandomValues(new Uint8Array(len));
  }
  // node fallback
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const crypto = require("crypto");
  return new Uint8Array(crypto.randomBytes(len));
}

function bufToBase64(buf: ArrayBuffer | Uint8Array): string {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  if (isNodeEnv()) {
    // Node: use Buffer
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Buffer = require("buffer").Buffer;
    return Buffer.from(u8).toString("base64");
  } else {
    let str = "";
    for (let i = 0; i < u8.length; i++) str += String.fromCharCode(u8[i]);
    return btoa(str);
  }
}

function base64ToBuf(b64: string): Uint8Array {
  if (isNodeEnv()) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Buffer = require("buffer").Buffer;
    const buf = Buffer.from(b64, "base64");
    return new Uint8Array(buf);
  } else {
    const bin = atob(b64);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  }
}

async function deriveKey(password: string, salt: Uint8Array, iterations = 200000, keyLen = 256) {
  const enc = new TextEncoder();
  const passKey = await subtle.importKey("raw", enc.encode(password), { name: "PBKDF2" }, false, ["deriveKey"]);
  const derived = await subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt,
      iterations,
      hash: "SHA-256",
    },
    passKey,
    { name: "AES-GCM", length: keyLen },
    false,
    ["encrypt", "decrypt"]
  );
  return derived;
}

/**
 * Encrypt JSON-serializable object or string with password.
 * Returns stringified JSON with fields: version, salt, iv, data (all base64).
 */
export async function encryptJson(payload: any, password: string): Promise<string> {
  const plaintext = typeof payload === "string" ? payload : JSON.stringify(payload);
  const salt = randBytes(16); // 128-bit salt
  const iv = randBytes(12); // 96-bit IV for AES-GCM
  const key = await deriveKey(password, salt);
  const enc = new TextEncoder().encode(plaintext);
  const cipher = await subtle.encrypt({ name: "AES-GCM", iv }, key, enc);
  const out = {
    version: 1,
    salt: bufToBase64(salt),
    iv: bufToBase64(iv),
    data: bufToBase64(cipher),
  };
  return JSON.stringify(out);
}

/**
 * Decrypt string produced by encryptJson.
 * Returns plaintext string (caller should JSON.parse if original was object).
 */
export async function decryptJson(encrypted: string, password: string): Promise<string> {
  const obj = JSON.parse(encrypted) as { version?: number; salt: string; iv: string; data: string };
  if (!obj || !obj.salt || !obj.iv || !obj.data) throw new Error("Invalid encrypted payload");
  const salt = base64ToBuf(obj.salt);
  const iv = base64ToBuf(obj.iv);
  const data = base64ToBuf(obj.data);
  const key = await deriveKey(password, salt);
  const plainBuf = await subtle.decrypt({ name: "AES-GCM", iv }, key, data.buffer);
  const dec = new TextDecoder().decode(plainBuf);
  return dec;
}

/**
 * Convenience: encrypt and return base64-ish JSON (string)
 */
export async function encryptString(plain: string, password: string) {
  return encryptJson(plain, password);
}

/**
 * Convenience: decrypt and return string
 */
export async function decryptString(encrypted: string, password: string) {
  return decryptJson(encrypted, password);
}

export default {
  encryptJson,
  decryptJson,
  encryptString,
  decryptString,
};
