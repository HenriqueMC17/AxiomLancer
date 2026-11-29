import crypto from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(crypto.scrypt);
const KEY_LENGTH = 64;

/**
 * Hash seguro de senhas com scrypt (nativo do Node.js) e salt aleatorio de 16 bytes.
 * Zero dependencias externas vulneraveis e protecao contra Rainbow Tables.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  return `${salt}:${derivedKey.toString("hex")}`;
}

/**
 * Verificacao em tempo constante via crypto.timingSafeEqual para mitigacao de Timing Attacks.
 */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  const expectedBuffer = Buffer.from(expectedHex, "hex");
  const derivedKey = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;

  if (expectedBuffer.length !== derivedKey.length) return false;
  return crypto.timingSafeEqual(expectedBuffer, derivedKey);
}
