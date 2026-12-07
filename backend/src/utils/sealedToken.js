import crypto from 'crypto';
import { env } from '../config/env.js';

/**
 * Small encrypted, self-expiring tokens (AES-256-GCM).
 *
 * Used where the server must remember something between two requests of
 * a visitor without an account — e.g. the correct answers of a demo test —
 * without storing it in the database and without the visitor being able
 * to read or change it (a JWT would be readable).
 */

let cachedKey = null;
const getKey = () => {
  if (!cachedKey) {
    cachedKey = crypto.createHash('sha256').update(`tezzprava-sealed:${env.jwtSecret}`).digest();
  }
  return cachedKey;
};

const IV_BYTES = 12;
const TAG_BYTES = 16;

/** Encrypts `payload` (any JSON value inside an object) for `ttlSeconds`. */
export const seal = (payload, ttlSeconds) => {
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + ttlSeconds * 1000 }), 'utf8');
  const encrypted = Buffer.concat([cipher.update(body), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
};

/** Returns the payload, or null if the token is malformed, tampered with or expired. */
export const unseal = (token) => {
  if (typeof token !== 'string' || token.length === 0 || token.length > 8192) return null;
  try {
    const buf = Buffer.from(token, 'base64url');
    if (buf.length <= IV_BYTES + TAG_BYTES) return null;
    const iv = buf.subarray(0, IV_BYTES);
    const tag = buf.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
    const encrypted = buf.subarray(IV_BYTES + TAG_BYTES);
    const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), iv);
    decipher.setAuthTag(tag);
    const data = JSON.parse(Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8'));
    if (!data || typeof data.exp !== 'number' || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
};
