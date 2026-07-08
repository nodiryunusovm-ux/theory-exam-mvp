import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { ApiError } from '../utils/ApiError.js';

const UPLOADS_DIR = 'uploads';

// ─── Storage engines ────────────────────────────────────────────────────────

const makeStorage = (subdir) =>
  multer.diskStorage({
    destination: (req, file, cb) => cb(null, `${UPLOADS_DIR}/${subdir}`),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${uuidv4()}${ext}`);
    },
  });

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

/** Question video (max 500 MB) */
export const uploadQuestionVideo = multer({
  storage: makeStorage('questions/videos'),
  fileFilter: videoFilter,
  limits: { fileSize: 500 * 1024 * 1024 },
});
