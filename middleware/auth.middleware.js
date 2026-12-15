'use strict';

const { verifyAccessToken } = require('../utils/jwt');
const { ApiError } = require('../utils/ApiError');
const { toUserResponse } = require('../utils/serializers');
const { User } = require('../models');

/**
 * Memastikan request membawa access token JWT yang valid, lalu menempelkan
 * data pengguna ke `req.user`.
 */
async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw ApiError.unauthorized('Header Authorization tidak ditemukan');
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (error) {
      throw ApiError.unauthorized('Access token tidak valid atau sudah kedaluwarsa');
    }

    const user = await User.findByPk(payload.sub);
    if (!user) {
      throw ApiError.unauthorized('Akun pemilik token sudah tidak tersedia');
    }
    if (user.isActive === false) {
      throw ApiError.forbidden('Akun ini sedang dinonaktifkan oleh admin');
    }

    req.user = toUserResponse(user);
    req.tokenPayload = payload;
    return next();
  } catch (error) {
    return next(error);
  }
}

/**
 * Sama seperti authenticate tetapi tidak mewajibkan token.
 * Dipakai pada endpoint yang hasilnya berbeda untuk pengguna login
 * (misalnya status keikutsertaan pada daftar rencana).
 */
async function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }
  return authenticate(req, res, next);
}

module.exports = { authenticate, optionalAuth };
