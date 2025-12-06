// tests/crypto.test.ts
import { describe, it, expect } from "vitest";
import { encryptJson, decryptJson } from "../lib/crypto";

describe("crypto: encrypt/decrypt", () => {
  it("encrypts and decrypts a small object", async () => {
    const obj = { hello: "world", n: 42, arr: [1, 2, 3] };
    const password = "test-password-123";
    const enc = await encryptJson(obj, password);
    expect(typeof enc).toBe("string");
    const dec = await decryptJson(enc, password);
    const parsed = JSON.parse(dec);
    expect(parsed.hello).toBe("world");
    expect(parsed.n).toBe(42);
    expect(Array.isArray(parsed.arr)).toBe(true);
  });

  it("fails decryption with wrong password", async () => {
    const obj = { x: 1 };
    const enc = await encryptJson(obj, "goodpass");
    await expect(decryptJson(enc, "badpass")).rejects.toThrow();
  });
});
