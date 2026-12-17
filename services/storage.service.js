'use strict';

const appConfig = require('../config/app');
const { ApiError } = require('../utils/ApiError');
const {
  toPublicUrl,
  buildRandomFilename,
  useCloudStorage,
} = require('../middleware/upload.middleware');

/**
 * Penyimpanan berkas:
 *  - driver `local`    : Multer menyimpan ke folder uploads/, URL /uploads/<nama>
 *  - driver `supabase` : buffer Multer diunggah ke Supabase Storage (wajib
 *    untuk Vercel karena filesystem serverless bersifat sementara/read-only)
 */

async function uploadToSupabase(buffer, filename, mimetype) {
  const { supabaseUrl, supabaseServiceRoleKey, supabaseBucket } = appConfig.storage;
  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new ApiError(
      500,
      'Penyimpanan cloud (Supabase Storage) belum dikonfigurasi pada server',
    );
  }

  const endpoint = `${supabaseUrl}/storage/v1/object/${encodeURIComponent(
    supabaseBucket,
  )}/${encodeURIComponent(filename)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${supabaseServiceRoleKey}`,
      apikey: supabaseServiceRoleKey,
      'Content-Type': mimetype,
      'x-upsert': 'false',
    },
    body: buffer,
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    console.error('[storage] Supabase Storage menolak unggahan:', response.status, detail);
    throw new ApiError(500, 'Gagal mengunggah foto ke penyimpanan cloud');
  }
}

/**
 * Menyimpan berkas hasil upload Multer dan mengembalikan URL publik yang
 * dapat diakses klien.
 */
async function saveUploadedFile(req, file) {
  if (!useCloudStorage) {
    return toPublicUrl(req, file.filename);
  }

  const filename = buildRandomFilename(file.originalname, file.mimetype);
  await uploadToSupabase(file.buffer, filename, file.mimetype);

  const { supabaseUrl, supabaseBucket } = appConfig.storage;
  return `${supabaseUrl}/storage/v1/object/public/${encodeURIComponent(
    supabaseBucket,
  )}/${encodeURIComponent(filename)}`;
}

module.exports = { saveUploadedFile };
