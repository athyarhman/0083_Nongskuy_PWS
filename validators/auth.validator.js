'use strict';

const { validate } = require('../utils/validate');

/** Skema validasi body untuk seluruh endpoint autentikasi & profil. */

const registerSchema = {
  name: { type: 'string', required: true, min: 3, max: 100, label: 'Nama' },
  email: { type: 'email', required: true },
  password: { type: 'password', required: true, min: 8, label: 'Password' },
  phone: { type: 'string', max: 25, label: 'Nomor telepon' },
  bio: { type: 'string', max: 500, label: 'Bio' },
};

const loginSchema = {
  email: { type: 'email', required: true },
  password: { type: 'string', required: true, label: 'Password' },
};

const refreshSchema = {
  refreshToken: { type: 'string', required: true, label: 'Refresh token' },
};

const updateProfileSchema = {
  name: { type: 'string', min: 3, max: 100, label: 'Nama' },
  phone: { type: 'string', max: 25, label: 'Nomor telepon' },
  bio: { type: 'string', max: 500, label: 'Bio' },
};

const changePasswordSchema = {
  currentPassword: { type: 'string', required: true, label: 'Password saat ini' },
  newPassword: { type: 'password', required: true, min: 8, label: 'Password baru' },
};

module.exports = {
  validateRegister: (body) => validate(body, registerSchema),
  validateLogin: (body) => validate(body, loginSchema),
  validateRefresh: (body) => validate(body, refreshSchema),
  validateUpdateProfile: (body) => validate(body, updateProfileSchema),
  validateChangePassword: (body) => validate(body, changePasswordSchema),
};
