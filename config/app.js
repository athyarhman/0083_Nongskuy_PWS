require('dotenv').config();

/**
 * Konfigurasi aplikasi (server, JWT, upload, penyimpanan berkas).
 * Ini satu-satunya tempat yang membaca process.env untuk kebutuhan non-database,
 * sehingga bagian lain cukup memakai objek `appConfig`.
 */
const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

function readSecret(name, fallback) {
  const value = process.env[name];
  if (value && value.trim() !== '') return value;

  if (isProduction) {
    throw new Error(`Environment variable ${name} wajib diisi pada mode production`);
  }
  return fallback;
}

const appConfig = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT || 3000),

  // Bila kosong, URL berkas mengikuti host request (ramah Vercel).
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || '').trim().replace(/\/+$/, ''),

  jwt: {
    accessSecret: readSecret('JWT_ACCESS_SECRET', 'nongskuy-development-access-secret'),
    refreshSecret: readSecret('JWT_REFRESH_SECRET', 'nongskuy-development-refresh-secret'),
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES || '15m',
    refreshExpiresDays: Number(process.env.JWT_REFRESH_DAYS || 7),
    issuer: 'nongskuy-api',
  },

  upload: {
    dir: process.env.UPLOAD_DIR || 'uploads',
    maxSizeBytes: 5 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    extensionByMimeType: {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
    },
  },

  storage: {
    driver: (process.env.STORAGE_DRIVER || 'local').trim().toLowerCase(),
    supabaseUrl: (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, ''),
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    supabaseBucket: process.env.SUPABASE_BUCKET || 'nongskuy',
  },
};

module.exports = appConfig;
