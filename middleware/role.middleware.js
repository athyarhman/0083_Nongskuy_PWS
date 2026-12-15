'use strict';

const { ApiError } = require('../utils/ApiError');

/**
 * Membatasi endpoint berdasarkan peran pengguna (otorisasi berbasis peran).
 * Contoh: router.post('/', authenticate, requireRole('ADMIN'), handler)
 */
function requireRole(...allowedRoles) {
  return function roleGuard(req, res, next) {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        ApiError.forbidden(
          `Akses ditolak. Fitur ini hanya untuk peran: ${allowedRoles.join(', ')}`,
        ),
      );
    }
    return next();
  };
}

module.exports = { requireRole };
