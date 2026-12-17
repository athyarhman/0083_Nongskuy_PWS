'use strict';

const appConfig = require('../config/app');
const { RefreshToken, User } = require('../models');
const { ApiError } = require('../utils/ApiError');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  secondsUntilExpiry,
} = require('../utils/jwt');
const {
  hashToken,
  randomToken,
  hashPassword,
  verifyPassword,
} = require('../utils/security');
const { toUserResponse } = require('../utils/serializers');

/**
 * Membuat satu sesi baru:
 *  - access token JWT berumur pendek (15 menit)
 *  - refresh token JWT berumur panjang (7 hari) yang hash SHA-256-nya
 *    dicatat di tabel refresh_tokens sehingga dapat dicabut/dirotasi.
 */
async function createSession(user) {
  const jti = randomToken(16);
  const refreshToken = signRefreshToken(user, jti);
  const expiresAt = new Date(
    Date.now() + appConfig.jwt.refreshExpiresDays * 24 * 60 * 60 * 1000,
  );

  await RefreshToken.create({
    userId: user.id,
    jti,
    tokenHash: hashToken(refreshToken),
    expiresAt,
  });

  const accessToken = signAccessToken(user);
  return {
    user: toUserResponse(user),
    tokenType: 'Bearer',
    accessToken,
    refreshToken,
    expiresIn: secondsUntilExpiry(accessToken),
    refreshExpiresAt: expiresAt.toISOString(),
  };
}

/** Mendaftarkan pengguna baru dengan peran USER lalu langsung membuat sesi. */
async function registerUser(data) {
  const existing = await User.findOne({ where: { email: data.email } });
  if (existing) {
    throw ApiError.conflict('Email sudah terdaftar. Silakan login atau gunakan email lain.');
  }

  const passwordHash = await hashPassword(data.password);
  const user = await User.create({
    name: data.name,
    email: data.email,
    passwordHash,
    phone: data.phone || null,
    bio: data.bio || null,
    role: 'USER',
  });

  return createSession(user);
}

/** Memeriksa kredensial lalu membuat sesi baru. */
async function loginUser(email, password) {
  const user = await User.scope('withPassword').findOne({ where: { email } });
  if (!user) {
    throw ApiError.unauthorized('Email atau password salah');
  }
  if (user.isActive === false) {
    throw ApiError.forbidden('Akun ini sedang dinonaktifkan oleh admin');
  }

  const passwordMatches = await verifyPassword(password, user.passwordHash);
  if (!passwordMatches) {
    throw ApiError.unauthorized('Email atau password salah');
  }

  return createSession(user);
}

/**
 * Memutar refresh token: token lama dicabut, sesi baru diterbitkan.
 *
 * Bila tanda tangan token valid tetapi token tidak ada di database, itu
 * indikasi token dipakai ulang, sehingga seluruh sesi pengguna dicabut.
 */
async function rotateRefreshToken(refreshToken) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (error) {
    throw ApiError.unauthorized('Refresh token tidak valid atau sudah kedaluwarsa');
  }

  const stored = await RefreshToken.findOne({
    where: { tokenHash: hashToken(refreshToken) },
  });

  if (!stored) {
    await revokeAllSessions(payload.sub);
    throw ApiError.unauthorized('Refresh token tidak dikenali. Silakan login ulang.');
  }
  if (stored.revokedAt) {
    throw ApiError.unauthorized('Refresh token sudah dicabut. Silakan login ulang.');
  }
  if (new Date(stored.expiresAt).getTime() < Date.now()) {
    throw ApiError.unauthorized('Refresh token sudah kedaluwarsa. Silakan login ulang.');
  }

  // Rotasi: token lama tidak boleh dipakai lagi.
  await stored.update({ revokedAt: new Date() });

  const user = await User.findByPk(stored.userId);
  if (!user || user.isActive === false) {
    throw ApiError.unauthorized('Akun sudah tidak aktif');
  }

  return createSession(user);
}

/** Mencabut satu refresh token (dipakai saat logout). */
async function revokeRefreshToken(refreshToken) {
  await RefreshToken.update(
    { revokedAt: new Date() },
    { where: { tokenHash: hashToken(refreshToken), revokedAt: null } },
  );
}

/** Mencabut seluruh sesi milik satu pengguna. */
async function revokeAllSessions(userId) {
  await RefreshToken.update(
    { revokedAt: new Date() },
    { where: { userId, revokedAt: null } },
  );
}

/** Memperbarui profil pengguna yang sedang login (nama, telepon, bio). */
async function updateProfile(userId, data) {
  if (Object.keys(data).length === 0) {
    throw ApiError.badRequest('Tidak ada data yang diubah');
  }
  await User.update(data, { where: { id: userId } });
  const user = await User.findByPk(userId);
  return toUserResponse(user);
}

/** Mengganti foto profil pengguna. */
async function updateAvatar(userId, avatarUrl) {
  await User.update({ avatarUrl }, { where: { id: userId } });
  const user = await User.findByPk(userId);
  return toUserResponse(user);
}

/** Mengubah password lalu mencabut seluruh sesi agar login ulang. */
async function changePassword(userId, currentPassword, newPassword) {
  const user = await User.scope('withPassword').findByPk(userId);
  if (!user) {
    throw ApiError.unauthorized('Akun pemilik token sudah tidak tersedia');
  }

  const matches = await verifyPassword(currentPassword, user.passwordHash);
  if (!matches) {
    throw ApiError.badRequest('Password saat ini tidak sesuai');
  }

  user.passwordHash = await hashPassword(newPassword);
  await user.save();
  await revokeAllSessions(userId);
}

module.exports = {
  createSession,
  registerUser,
  loginUser,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeAllSessions,
  updateProfile,
  updateAvatar,
  changePassword,
};
