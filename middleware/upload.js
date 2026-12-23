const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const AppError = require('../utils/AppError');

const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'application/pdf',
]);

const EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'application/pdf': '.pdf',
};

function storageFor(folder) {
  const dir = path.join(UPLOAD_ROOT, folder);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, dir),
    filename: (req, file, cb) => {
      const safeExt = EXT_BY_MIME[file.mimetype] || path.extname(file.originalname).toLowerCase();
      const unique = crypto.randomBytes(12).toString('hex');
      cb(null, `${Date.now()}-${unique}${safeExt}`);
    },
  });
}

function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME.has(file.mimetype)) {
    return cb(new AppError('Unsupported file type. Allowed: JPG, PNG, WEBP, GIF, SVG, PDF.', 400));
  }
  cb(null, true);
}

function makeUploader(folder) {
  return multer({
    storage: storageFor(folder),
    fileFilter,
    limits: { fileSize: 8 * 1024 * 1024, files: 10 }, // 8MB per file
  });
}

const ALLOWED_FOLDERS = new Set(['products', 'lookbook', 'media']);

/**
 * A single uploader whose destination folder is resolved per-file from the
 * `folder` text field on the incoming form. This works because the browser
 * sends multipart fields in the order they were appended to FormData, and
 * the admin dashboard always appends `folder` before the file(s) — so
 * multer has already parsed it into req.body by the time this runs.
 * Falls back to 'media' if the field is missing or invalid.
 */
const dynamicStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = ALLOWED_FOLDERS.has(req.body.folder) ? req.body.folder : 'media';
    const dir = path.join(UPLOAD_ROOT, folder);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    req.body.folder = folder; // normalize so the controller sees the resolved value
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const safeExt = EXT_BY_MIME[file.mimetype] || path.extname(file.originalname).toLowerCase();
    const unique = crypto.randomBytes(12).toString('hex');
    cb(null, `${Date.now()}-${unique}${safeExt}`);
  },
});

const dynamicUploader = multer({
  storage: dynamicStorage,
  fileFilter,
  limits: { fileSize: 8 * 1024 * 1024, files: 10 },
});

module.exports = { makeUploader, dynamicUploader, UPLOAD_ROOT, ALLOWED_FOLDERS };
