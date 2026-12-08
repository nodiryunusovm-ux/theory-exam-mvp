import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { ApiError } from '../utils/ApiError.js';

// Absolute path (backend/uploads) — the same folder app.js serves at
// /uploads, no matter which directory the server is started from.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.join(__dirname, '..', '..', 'uploads');

// ─── Storage engines ────────────────────────────────────────────────────────

const makeStorage = (subdir) => {
  const dir = path.join(UPLOADS_DIR, subdir);
  // multer doesn't create missing folders, and a fresh clone has none.
  fs.mkdirSync(dir, { recursive: true });
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, dir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${uuidv4()}${ext}`);
    },
  });
};

/**
 * Turns a stored public URL like "/uploads/questions/images/x.jpg" into
 * its absolute path on disk, or null if it isn't one of our uploads.
 * Guards against "../" so a crafted value can't point outside UPLOADS_DIR.
 */
export const uploadPathFromUrl = (url) => {
  if (typeof url !== 'string' || !url.startsWith('/uploads/')) return null;
  const abs = path.resolve(UPLOADS_DIR, url.slice('/uploads/'.length));
  return abs.startsWith(UPLOADS_DIR + path.sep) ? abs : null;
};

// ─── File type filters ───────────────────────────────────────────────────────

const videoFilter = (req, file, cb) => {
  const allowed = ['.mp4', '.webm', '.mov', '.avi'];
  const ext = path.extname(file.originalname).toLowerCase();
  allowed.includes(ext)
    ? cb(null, true)
    : cb(new ApiError(400, `Invalid video format. Allowed: ${allowed.join(', ')}`));
};

const imageFilter = (req, file, cb) => {
  const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
  const ext = path.extname(file.originalname).toLowerCase();
  allowed.includes(ext)
    ? cb(null, true)
    : cb(new ApiError(400, `Invalid image format. Allowed: ${allowed.join(', ')}`));
};

// ─── Multer instances ────────────────────────────────────────────────────────

/** Topic thumbnail (max 10 MB) */
export const uploadTopicThumbnail = multer({
  storage: makeStorage('images'),
  fileFilter: imageFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
});

/** Question image (max 10 MB) */
export const uploadQuestionImage = multer({
  storage: makeStorage('questions/images'),
  fileFilter: imageFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
});

/** Question video (max 100 MB — explanations are short clips; the file is
 *  read into memory once to send it to storage). */
export const uploadQuestionVideo = multer({
  storage: makeStorage('questions/videos'),
  fileFilter: videoFilter,
  limits: { fileSize: 100 * 1024 * 1024 },
});
