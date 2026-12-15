'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const appConfig = require('../config/app');
const { ApiError } = require('../utils/ApiError');

const PROJECT_ROOT = path.join(__dirname, '..');
const uploadDir = path.isAbsolute(appConfig.upload.dir)
  ? appConfig.upload.dir
  : path.join(PROJECT_ROOT, appConfig.upload.dir);

/** Driver `supabase` menyimpan berkas di memori lalu diunggah ke cloud storage. */
const useCloudStorage = appConfig.storage.driver === 'supabase';

if (!useCloudStorage) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

/**
 * Nama berkas acak: timestamp + 6 byte acak + ekstensi sesuai tipe MIME.
 * Nama asli dari pengguna tidak pernah dipakai (mencegah path traversal).
 */
function buildRandomFilename(originalname, mimetype) {
  const extension =
    appConfig.upload.extensionByMimeType[mimetype] ||
    path.extname(originalname || '').toLowerCase() ||
    '.jpg';
  return `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${extension}`;
}

const storage = useCloudStorage
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (req, file, cb) => cb(null, uploadDir),
      filename: (req, file, cb) => cb(null, buildRandomFilename(file.originalname, file.mimetype)),
    });

function fileFilter(req, file, cb) {
  if (!appConfig.upload.allowedMimeTypes.includes(file.mimetype)) {
    return cb(ApiError.badRequest('Format file harus JPG, PNG, atau WEBP'));
  }
  return cb(null, true);
}

/** Instance Multer dengan batas 5 MB dan whitelist MIME JPG/PNG/WEBP. */
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: appConfig.upload.maxSizeBytes },
});

/** Mengubah nama berkas lokal menjadi URL absolut yang bisa diakses klien. */
function toPublicUrl(req, filename) {
  const baseUrl = appConfig.publicBaseUrl || `${req.protocol}://${req.get('host')}`;
  return `${baseUrl}/uploads/${filename}`;
}

module.exports = {
  upload,
  uploadDir,
  toPublicUrl,
  buildRandomFilename,
  useCloudStorage,
};
