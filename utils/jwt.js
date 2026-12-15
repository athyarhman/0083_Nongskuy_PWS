'use strict';

const jwt = require('jsonwebtoken');
const appConfig = require('../config/app');

/**
 * Access token: JWT berumur pendek (15 menit) yang dikirim di header
 * Authorization. Payload sengaja ringkas (id, role, nama).
 */
function signAccessToken(user) {
  return jwt.sign(
    { sub: String(user.id), role: user.role, name: user.name },
    appConfig.jwt.accessSecret,
    { expiresIn: appConfig.jwt.accessExpiresIn, issuer: appConfig.jwt.issuer },
  );
}

/**
 * Refresh token: JWT berumur panjang (7 hari) dengan secret berbeda dan jti
 * unik. Hash-nya dicatat di tabel refresh_tokens agar dapat dicabut/dirotasi.
 */
function signRefreshToken(user, tokenId) {
  return jwt.sign(
    { sub: String(user.id), jti: tokenId, type: 'refresh' },
    appConfig.jwt.refreshSecret,
    {
      expiresIn: `${appConfig.jwt.refreshExpiresDays}d`,
      issuer: appConfig.jwt.issuer,
    },
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, appConfig.jwt.accessSecret, {
    issuer: appConfig.jwt.issuer,
  });
}

function verifyRefreshToken(token) {
  return jwt.verify(token, appConfig.jwt.refreshSecret, {
    issuer: appConfig.jwt.issuer,
  });
}

/** Sisa umur access token dalam detik (untuk dijadwalkan klien). */
function secondsUntilExpiry(token) {
  const decoded = jwt.decode(token);
  if (!decoded || !decoded.exp) return 0;
  return Math.max(0, decoded.exp - Math.floor(Date.now() / 1000));
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  secondsUntilExpiry,
};
