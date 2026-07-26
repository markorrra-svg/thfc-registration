/**
 * uploadConfig.js
 * ----------------------------------------------------------------
 * Multer configuration for receipt uploads. Files are stored on
 * disk in /server/uploads with a collision-proof filename
 * (timestamp + random suffix + sanitized original name). Only
 * jpg / jpeg / png / pdf under 10 MB are accepted.
 * ----------------------------------------------------------------
 */

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.pdf'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

function sanitizeFileName(name) {
  return name
    .replace(/[^a-zA-Z0-9.\-_]/g, '_')
    .slice(-80); // keep it short
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    const ext = path.extname(file.originalname).toLowerCase();
    const base = sanitizeFileName(path.basename(file.originalname, ext));
    cb(null, `${uniqueSuffix}-${base}${ext}`);
  },
});

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_MIME_TYPES.includes(file.mimetype) && ALLOWED_EXTENSIONS.includes(ext)) {
    return cb(null, true);
  }
  cb(new Error('INVALID_FILE_TYPE'));
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

module.exports = { upload, UPLOAD_DIR, MAX_FILE_SIZE };
