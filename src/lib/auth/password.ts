import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;
const SCRYPT_OPTIONS = {
  N: 16_384,
  r: 8,
  p: 1,
  maxmem: 32 * 1024 * 1024,
};

function normalizePassword(password: string) {
  return password.normalize("NFKC");
}

function deriveKey(password: string, salt: Buffer, keyLength: number) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, keyLength, SCRYPT_OPTIONS, (error, derivedKey) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(derivedKey);
    });
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const derivedKey = await deriveKey(normalizePassword(password), salt, KEY_LENGTH);

  return `scrypt$${salt.toString("base64url")}$${derivedKey.toString("base64url")}`;
}

export async function verifyPassword(password: string, passwordHash: string) {
  const [algorithm, encodedSalt, encodedHash] = passwordHash.split("$");

  if (algorithm !== "scrypt" || !encodedSalt || !encodedHash) {
    return false;
  }

  try {
    const salt = Buffer.from(encodedSalt, "base64url");
    const storedHash = Buffer.from(encodedHash, "base64url");
    const derivedKey = await deriveKey(
      normalizePassword(password),
      salt,
      storedHash.length,
    );

    return (
      storedHash.length === derivedKey.length &&
      timingSafeEqual(storedHash, derivedKey)
    );
  } catch {
    return false;
  }
}