require('dotenv').config();

/**
 * Konfigurasi database untuk Sequelize (gaya sequelize-cli).
 *
 * - development : membaca variabel DB_* dari .env (PostgreSQL lokal).
 * - production  : membaca POSTGRES_URL (Supabase / Vercel) dan memakai SSL.
 */
const development = {
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASS || 'postgres',
  database: process.env.DB_DATABASE || 'nongskuy',
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 5432),
  dialect: process.env.DB_DIALECT || 'postgres',
  logging: process.env.DB_LOGGING === 'true' ? console.log : false,
};

const production = {
  use_env_variable: 'POSTGRES_URL',
  dialect: 'postgres',
  logging: false,
  pool: { max: 3, min: 0, acquire: 60000, idle: 10000 },
  dialectOptions: {
    ssl: {
      require: true,
      rejectUnauthorized: false,
    },
  },
};

module.exports = { development, production };
