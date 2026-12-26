import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const COST = 16_384;
const KEY_LENGTH = 32;

function derive(passcode: string, salt: Buffer, cost: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(passcode.normalize("NFKC"), salt, KEY_LENGTH, { N: cost, r: 8, p: 1 }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

/** Salted slow hash, stored as scrypt$cost$salt$key. The passcode itself is never stored. */
export async function hashPasscode(passcode: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(passcode, salt, COST);
  return `scrypt$${COST}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPasscode(passcode: string, stored: string): Promise<boolean> {
  const [scheme, cost, salt, key] = stored.split("$");
  if (scheme !== "scrypt" || !cost || !salt || !key) return false;
  const expected = Buffer.from(key, "base64");
  const actual = await derive(passcode, Buffer.from(salt, "base64"), Number(cost));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

const ONE_TIME_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** Random one-time passcode an organiser hands over; the person must replace it at first sign-in. */
export function newOneTimePasscode(): string {
  let out = "";
  while (out.length < 10) {
    for (const byte of crypto.getRandomValues(new Uint8Array(16))) {
      // 248 is the largest multiple of 31 below 256, so every character is equally likely.
      if (byte < 248 && out.length < 10) out += ONE_TIME_ALPHABET[byte % ONE_TIME_ALPHABET.length];
    }
  }
  return out;
}
