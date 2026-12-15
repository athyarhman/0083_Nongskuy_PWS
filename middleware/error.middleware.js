'use strict';

const { ApiError } = require('../utils/ApiError');
const appConfig = require('../config/app');

/** Handler untuk endpoint yang tidak dikenal. */
function notFoundHandler(req, res, next) {
  next(ApiError.notFound(`Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`));
}

/**
 * Error handler pusat.
 *
 * Semua error (ApiError, error validasi Sequelize, error PostgreSQL, Multer,
 * dan JSON rusak) diterjemahkan menjadi { success:false, message, errors? }
 * sehingga klien memiliki satu jalur penanganan error.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || 'Terjadi kesalahan pada server';
  let details = error.details;

  const pgCode =
    error.code ||
    (error.parent && error.parent.code) ||
    (error.original && error.original.code);
  const pgDetail = error.detail || (error.parent && error.parent.detail);
  const pgConstraint = error.constraint || (error.parent && error.parent.constraint);

  if (error.name === 'SequelizeValidationError') {
    statusCode = 400;
    message = 'Data yang dikirim belum lengkap atau tidak valid';
    details = (error.errors || []).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  } else if (error.name === 'SequelizeUniqueConstraintError' || pgCode === '23505') {
    statusCode = 409;
    message = 'Data sudah ada. Gunakan nilai lain.';
    if (pgConstraint || pgDetail) {
      details = [{ field: pgConstraint, message: pgDetail }];
    }
  } else if (error.name === 'SequelizeForeignKeyConstraintError' || pgCode === '23503') {
    statusCode = 409;
    message = 'Data masih terhubung dengan data lain sehingga tidak bisa diproses.';
  } else if (error.name === 'SequelizeDatabaseError' && pgCode === '22P02') {
    statusCode = 400;
    message = 'Format identifier tidak valid.';
  } else if (pgCode === '22P02') {
    statusCode = 400;
    message = 'Format identifier tidak valid.';
  } else if (error.name === 'MulterError') {
    statusCode = 400;
    message =
      error.code === 'LIMIT_FILE_SIZE'
        ? 'Ukuran file melebihi batas 5 MB'
        : `Upload gagal: ${error.message}`;
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Body request bukan JSON yang valid';
  } else if (error.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Ukuran body request terlalu besar';
  }

  if (statusCode >= 500) {
    console.error('[error]', error);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { errors: details } : {}),
    ...(appConfig.nodeEnv === 'development' && statusCode >= 500 ? { stack: error.stack } : {}),
  });
}

module.exports = { notFoundHandler, errorHandler };
