// path: lib/crypto.ts
/**
 * Client-side encryption helpers (Web Crypto API)
 * Data layout: [salt(16)] [iv(12)] [ciphertext...]
 */

export async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder()
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 250000,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
  return key
}

export async function encryptBlobForExport(blob: Blob, password: string): Promise<ArrayBuffer> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(password, salt)
  const data = await blob.arrayBuffer()
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data)
  const out = new Uint8Array(salt.byteLength + iv.byteLength + encrypted.byteLength)
  out.set(salt, 0)
  out.set(iv, salt.byteLength)
  out.set(new Uint8Array(encrypted), salt.byteLength + iv.byteLength)
  return out.buffer
}

export async function decryptMindpet(buffer: ArrayBuffer, password: string): Promise<Blob> {
  const b = new Uint8Array(buffer)
  const salt = b.slice(0, 16)
  const iv = b.slice(16, 28)
  const ct = b.slice(28)
  const key = await deriveKey(password, salt)
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct)
  return new Blob([decrypted], { type: 'application/json' })
}
