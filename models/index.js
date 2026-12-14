'use strict';

const fs = require('fs');
const path = require('path');
const Sequelize = require('sequelize');
const pg = require('pg');

const basename = path.basename(__filename);
const env = process.env.NODE_ENV || 'development';
const configs = require(path.join(__dirname, '..', 'config', 'config.js'));
const config = configs[env];

if (!config) {
  throw new Error(`Konfigurasi database untuk NODE_ENV="${env}" tidak ditemukan`);
}

const db = {};
let sequelize;

if (config.use_env_variable) {
  const connectionUrl = process.env[config.use_env_variable];
  if (!connectionUrl) {
    throw new Error(`Environment variable ${config.use_env_variable} belum diisi`);
  }

  // Parameter sslmode dari Supabase dapat memaksa mode verifikasi yang tidak
  // didukung pg di Vercel; SSL diatur eksplisit lewat dialectOptions.
  const url = new URL(connectionUrl);
  url.searchParams.delete('sslmode');

  const { use_env_variable: _ignored, ...options } = config;
  sequelize = new Sequelize(url.toString(), {
    ...options,
    dialect: 'postgres',
    dialectModule: pg,
    dialectOptions: {
      ...(options.dialectOptions || {}),
      ssl: { require: true, rejectUnauthorized: false },
    },
  });
} else {
  sequelize = new Sequelize(config.database, config.username, config.password, {
    ...config,
    dialectModule: pg,
  });
}

fs.readdirSync(__dirname)
  .filter((file) => {
    return (
      file.indexOf('.') !== 0 &&
      file !== basename &&
      file.slice(-3) === '.js' &&
      file.indexOf('.test.js') === -1
    );
  })
  .forEach((file) => {
    const model = require(path.join(__dirname, file))(sequelize, Sequelize.DataTypes);
    db[model.name] = model;
  });

Object.keys(db).forEach((modelName) => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
