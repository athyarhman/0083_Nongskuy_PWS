'use strict';

const { asyncHandler } = require('../utils/asyncHandler');
const { ApiError } = require('../utils/ApiError');
const { ok, created } = require('../utils/response');
const authValidator = require('../validators/auth.validator');
const authService = require('../services/auth.service');
const storageService = require('../services/storage.service');

/** POST /api/auth/register */
const register = asyncHandler(async (req, res) => {
  const data = authValidator.validateRegister(req.body);
  const session = await authService.registerUser(data);
  return created(res, session, 'Registrasi berhasil. Selamat bergabung di Nongskuy!');
});

/** POST /api/auth/login */
const login = asyncHandler(async (req, res) => {
  const data = authValidator.validateLogin(req.body);
  const session = await authService.loginUser(data.email, data.password);
  return ok(res, session, 'Login berhasil');
});

/** POST /api/auth/refresh */
const refresh = asyncHandler(async (req, res) => {
  const data = authValidator.validateRefresh(req.body);
  const session = await authService.rotateRefreshToken(data.refreshToken);
  return ok(res, session, 'Token berhasil diperbarui');
});

/** POST /api/auth/logout */
const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.body && req.body.refreshToken;
  if (refreshToken) {
    await authService.revokeRefreshToken(String(refreshToken));
  }
  return ok(res, null, 'Logout berhasil');
});

/** GET /api/auth/me */
const me = asyncHandler(async (req, res) => ok(res, req.user, 'Profil berhasil dimuat'));

/** PATCH /api/auth/me */
const updateMe = asyncHandler(async (req, res) => {
  const data = authValidator.validateUpdateProfile(req.body);
  const user = await authService.updateProfile(req.user.id, data);
  return ok(res, user, 'Profil berhasil diperbarui');
});

/** POST /api/auth/me/avatar (multipart/form-data, field: avatar) */
const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('File foto tidak ditemukan. Kirim file pada field "avatar".');
  }
  const avatarUrl = await storageService.saveUploadedFile(req, req.file);
  const user = await authService.updateAvatar(req.user.id, avatarUrl);
  return ok(res, user, 'Foto profil berhasil diperbarui');
});

/** POST /api/auth/change-password */
const changePassword = asyncHandler(async (req, res) => {
  const data = authValidator.validateChangePassword(req.body);
  await authService.changePassword(req.user.id, data.currentPassword, data.newPassword);
  return ok(res, null, 'Password berhasil diubah. Silakan login kembali.');
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  me,
  updateMe,
  uploadAvatar,
  changePassword,
};
