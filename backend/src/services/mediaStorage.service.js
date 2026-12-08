import fs from 'fs';
import path from 'path';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { uploadPathFromUrl } from '../config/multer.js';
import { signS3Request, payloadHash } from '../utils/s3Sign.js';

/**
 * Where uploaded images and videos live.
 *  - Cloudflare R2 when configured (R2_* + MEDIA_PUBLIC_URL): files survive
 *    restarts and are served by Cloudflare, not by our server.
 *  - Otherwise the server's own disk under /uploads (local development).
 * Multer always writes the upload to disk first; with R2 the file is then
 * sent to the bucket and the local copy removed.
 */

export const isRemoteStorage = () => Boolean(
  env.r2AccountId && env.r2AccessKeyId && env.r2SecretAccessKey && env.r2Bucket && env.mediaPublicUrl
);

const CONTENT_TYPES = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.avi': 'video/x-msvideo',
};
export const contentTypeFor = (filename) => CONTENT_TYPES[path.extname(filename).toLowerCase()] || 'application/octet-stream';

const endpoint = () => env.r2Endpoint || `https://${env.r2AccountId}.r2.cloudflarestorage.com`;
const objectUrl = (key) => `${endpoint()}/${env.r2Bucket}/${key}`;
export const publicUrlFor = (key) => `${env.mediaPublicUrl}/${key}`;

/** The bucket key of one of our R2 files, or null for anything else. */
export const keyFromPublicUrl = (url) => {
  if (!env.mediaPublicUrl || typeof url !== 'string') return null;
  const prefix = `${env.mediaPublicUrl}/`;
  if (!url.startsWith(prefix)) return null;
  const key = url.slice(prefix.length);
  return key && !key.includes('..') ? key : null;
};

const r2Request = async (method, key, { body, headers = {} } = {}) => {
  const url = objectUrl(key);
  const signed = signS3Request({
    method, url, headers, bodyHash: payloadHash(body),
    accessKeyId: env.r2AccessKeyId, secretAccessKey: env.r2SecretAccessKey,
  });
  const res = await fetch(url, { method, headers: signed, body, signal: AbortSignal.timeout(120_000) });
  if (!res.ok && !(method === 'DELETE' && res.status === 404)) {
    const text = await res.text().catch(() => '');
    throw new Error(`R2 ${method} ${key}: HTTP ${res.status} ${text.slice(0, 200)}`);
  }
  return res;
};

const removeLocal = (filePath) => {
  try {
    if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch { /* already gone */ }
};

/** Deletes an upload that won't be used (e.g. the question doesn't exist). */
export const discardUpload = (file) => removeLocal(file?.path);

/**
 * Saves an upload multer has written to disk. `folder` is the place inside
 * storage, e.g. "questions/images". Returns { url, key } to store in the DB.
 */
export const storeUpload = async (file, folder) => {
  if (!isRemoteStorage()) {
    return { url: `/uploads/${folder}/${file.filename}`, key: file.filename };
  }
  const key = `${folder}/${file.filename}`;
  try {
    const body = await fs.promises.readFile(file.path);
    await r2Request('PUT', key, {
      body,
      headers: {
        'content-type': contentTypeFor(file.filename),
        // File names are unique (uuid), so the file never changes: cache forever.
        'cache-control': 'public, max-age=31536000, immutable',
      },
    });
    return { url: publicUrlFor(key), key };
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`⚠️  Upload to R2 failed: ${err.message}`);
    throw new ApiError(502, 'Could not save the file. Please try again.', [], 'MEDIA_UPLOAD_FAILED');
  } finally {
    removeLocal(file.path);
  }
};

/** Deletes a stored file by its URL (ours on R2 or on disk). Never throws. */
export const removeStored = async (url) => {
  try {
    const key = keyFromPublicUrl(url);
    if (key && isRemoteStorage()) {
      await r2Request('DELETE', key);
      return;
    }
    removeLocal(uploadPathFromUrl(url));
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`⚠️  Could not delete ${url}: ${err.message}`);
  }
};
