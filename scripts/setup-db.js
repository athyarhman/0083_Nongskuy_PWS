'use strict';

/**
 * Skrip pembuatan struktur database (npm run db:setup).
 *
 * 1. (development) Terhubung ke database bawaan `postgres` lalu membuat
 *    database aplikasi bila belum ada.
 * 2. `sequelize.sync({ force: true })` membangun ulang seluruh tabel, kolom,
 *    foreign key, unique constraint, dan 12 index dari definisi model.
 * 3. Objek yang tidak bisa dinyatakan lewat model Sequelize ditambahkan
 *    lewat SQL: CHECK constraint, fungsi `set_updated_at()`, dan trigger
 *    `updated_at` untuk tabel users, cafes, hangout_plans, dan reviews.
 *
 * Jalankan dengan: npm run db:setup
 * Lanjutkan dengan : npm run db:seed
 */

require('dotenv').config();

const { Client } = require('pg');
const configs = require('../config/config');
const { sequelize } = require('../models');

const env = process.env.NODE_ENV || 'development';
const dbConfig = configs[env];

/** Nama 12 index yang wajib ada sesuai rancangan basis data (SRS 4.4). */
const REQUIRED_INDEXES = [
  'idx_users_role',
  'idx_refresh_tokens_user',
  'idx_cafes_name',
  'idx_cafes_district',
  'idx_plans_host',
  'idx_plans_cafe',
  'idx_plans_status',
  'idx_plans_scheduled',
  'idx_participants_plan',
  'idx_participants_user',
  'idx_reviews_cafe',
  'idx_reviews_user',
];

const UPDATED_AT_TABLES = ['users', 'cafes', 'hangout_plans', 'reviews'];

/** Kolom waktu yang di skema PostgreSQL diberi DEFAULT NOW(). */
const TIMESTAMP_DEFAULTS = [
  ['users', 'created_at'],
  ['users', 'updated_at'],
  ['refresh_tokens', 'created_at'],
  ['cafes', 'created_at'],
  ['cafes', 'updated_at'],
  ['hangout_plans', 'created_at'],
  ['hangout_plans', 'updated_at'],
  ['plan_participants', 'joined_at'],
  ['reviews', 'created_at'],
  ['reviews', 'updated_at'],
];

const CHECK_CONSTRAINTS = [
  ['users', 'chk_users_role', "role IN ('ADMIN', 'USER')"],
  ['cafes', 'chk_cafes_latitude', 'latitude BETWEEN -90 AND 90'],
  ['cafes', 'chk_cafes_longitude', 'longitude BETWEEN -180 AND 180'],
  ['cafes', 'chk_cafes_price_range', "price_range IN ('MURAH', 'SEDANG', 'MAHAL')"],
  ['hangout_plans', 'chk_plans_max_participants', 'max_participants BETWEEN 2 AND 20'],
  ['hangout_plans', 'chk_plans_status', "status IN ('OPEN', 'FULL', 'CANCELLED', 'COMPLETED')"],
  ['hangout_plans', 'chk_plans_gender_preference', "gender_preference IN ('ANY', 'PRIA', 'WANITA')"],
  ['plan_participants', 'chk_participants_status', "status IN ('PENDING', 'APPROVED', 'REJECTED', 'LEFT')"],
  ['reviews', 'chk_reviews_rating', 'rating BETWEEN 1 AND 5'],
];

/** (development) Membuat database aplikasi bila belum ada. */
async function ensureDatabaseExists() {
  if (dbConfig.use_env_variable) {
    console.log(`[setup] mode ${env}: memakai koneksi ${dbConfig.use_env_variable}`);
    return;
  }

  const adminClient = new Client({
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.username,
    password: dbConfig.password,
    database: 'postgres',
  });

  await adminClient.connect();
  try {
    const check = await adminClient.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      dbConfig.database,
    ]);

    if (check.rowCount === 0) {
      const safeName = dbConfig.database.replace(/"/g, '""');
      await adminClient.query(`CREATE DATABASE "${safeName}"`);
      console.log(`[setup] database "${dbConfig.database}" dibuat`);
    } else {
      console.log(`[setup] database "${dbConfig.database}" sudah ada`);
    }
  } finally {
    await adminClient.end();
  }
}

/** Membangun ulang tabel dan index dari model Sequelize. */
async function syncModels() {
  await sequelize.sync({ force: true });
  console.log('[setup] tabel, relasi, dan index dari model Sequelize berhasil dibuat');
}

/** Menambahkan CHECK constraint, fungsi trigger, dan trigger updated_at. */
async function applyDatabaseObjects() {
  const statements = [];

  statements.push(`
    CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = NOW();
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);

  for (const table of UPDATED_AT_TABLES) {
    const triggerName = `trg_${table}_updated_at`;
    statements.push(`DROP TRIGGER IF EXISTS ${triggerName} ON "${table}";`);
    statements.push(`
      CREATE TRIGGER ${triggerName}
      BEFORE UPDATE ON "${table}"
      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    `);
  }

  for (const [table, name, expression] of CHECK_CONSTRAINTS) {
    statements.push(`ALTER TABLE "${table}" DROP CONSTRAINT IF EXISTS ${name};`);
    statements.push(`ALTER TABLE "${table}" ADD CONSTRAINT ${name} CHECK (${expression});`);
  }

  // Sequelize tidak menambahkan DEFAULT NOW() pada kolom waktu; samakan
  // dengan rancangan basis data agar insert SQL langsung tetap aman.
  for (const [table, column] of TIMESTAMP_DEFAULTS) {
    statements.push(`ALTER TABLE "${table}" ALTER COLUMN "${column}" SET DEFAULT NOW();`);
  }

  for (const statement of statements) {
    await sequelize.query(statement);
  }
  console.log(
    `[setup] ${CHECK_CONSTRAINTS.length} CHECK constraint, fungsi set_updated_at(), ` +
      `dan ${UPDATED_AT_TABLES.length} trigger updated_at berhasil dibuat`,
  );
}

/** Memeriksa bahwa seluruh index, unique constraint, dan trigger benar-benar ada. */
async function verifySchema() {
  const [indexes] = await sequelize.query(
    "SELECT indexname FROM pg_indexes WHERE schemaname = 'public'",
  );
  const indexNames = new Set(indexes.map((row) => row.indexname));
  const missingIndexes = REQUIRED_INDEXES.filter((name) => !indexNames.has(name));
  if (missingIndexes.length > 0) {
    throw new Error(`Index tidak ditemukan: ${missingIndexes.join(', ')}`);
  }

  const [uniques] = await sequelize.query(
    `SELECT indexname FROM pg_indexes
     WHERE schemaname = 'public' AND indexdef LIKE 'CREATE UNIQUE INDEX%'`,
  );
  const uniqueNames = uniques.map((row) => row.indexname);

  const [checks] = await sequelize.query(
    `SELECT conname FROM pg_constraint WHERE contype = 'c' AND connamespace = 'public'::regnamespace`,
  );
  const missingChecks = CHECK_CONSTRAINTS.filter(
    ([, name]) => !checks.some((row) => row.conname === name),
  ).map(([, name]) => name);
  if (missingChecks.length > 0) {
    throw new Error(`CHECK constraint tidak ditemukan: ${missingChecks.join(', ')}`);
  }

  const [triggers] = await sequelize.query(
    `SELECT tgname FROM pg_trigger WHERE NOT tgisinternal`,
  );
  const triggerNames = new Set(triggers.map((row) => row.tgname));
  const missingTriggers = UPDATED_AT_TABLES.map((table) => `trg_${table}_updated_at`).filter(
    (name) => !triggerNames.has(name),
  );
  if (missingTriggers.length > 0) {
    throw new Error(`Trigger tidak ditemukan: ${missingTriggers.join(', ')}`);
  }

  const [defaults] = await sequelize.query(
    `SELECT table_name, column_name, column_default
     FROM information_schema.columns
     WHERE table_schema = 'public' AND column_default LIKE 'now()%'`,
  );
  const defaultKeys = new Set(defaults.map((row) => `${row.table_name}.${row.column_name}`));
  const missingDefaults = TIMESTAMP_DEFAULTS.filter(
    ([table, column]) => !defaultKeys.has(`${table}.${column}`),
  ).map(([table, column]) => `${table}.${column}`);
  if (missingDefaults.length > 0) {
    throw new Error(`Kolom tanpa DEFAULT NOW(): ${missingDefaults.join(', ')}`);
  }

  console.log(`[setup] verifikasi: ${REQUIRED_INDEXES.length} index bernama lengkap`);
  console.log(`[setup] verifikasi: ${CHECK_CONSTRAINTS.length} CHECK constraint lengkap`);
  console.log(`[setup] verifikasi: ${UPDATED_AT_TABLES.length} trigger updated_at lengkap`);
  console.log(`[setup] unique index: ${uniqueNames.join(', ')}`);
}

async function main() {
  await ensureDatabaseExists();
  await syncModels();
  await applyDatabaseObjects();
  await verifySchema();
  await sequelize.close();
  console.log('[setup] selesai. Lanjutkan dengan: npm run db:seed');
}

main().catch(async (error) => {
  console.error('[setup] gagal:', error.message);
  if (error.parent && error.parent.detail) console.error('[setup] detail:', error.parent.detail);
  try {
    await sequelize.close();
  } catch (_) {
    // abaikan error penutupan koneksi saat gagal
  }
  process.exit(1);
});
