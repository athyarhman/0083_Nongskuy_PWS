'use strict';

/**
 * Error yang membawa status HTTP sehingga bisa diterjemahkan langsung
 * oleh middleware error handler pusat.
 */
class ApiError extends Error {
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
  }

  static badRequest(message, details) {
    return new ApiError(400, message, details);
  }

  static unauthorized(message = 'Sesi tidak valid, silakan login ulang') {
    return new ApiError(401, message);
  }

  static forbidden(message = 'Anda tidak memiliki hak akses untuk aksi ini') {
    return new ApiError(403, message);
  }

  static notFound(message = 'Data tidak ditemukan') {
    return new ApiError(404, message);
  }

  static conflict(message) {
    return new ApiError(409, message);
  }
}

module.exports = { ApiError };
