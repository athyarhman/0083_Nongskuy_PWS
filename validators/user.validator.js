'use strict';

const { ApiError } = require('../utils/ApiError');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ROLES = ['ADMIN', 'USER'];

/** Validasi payload pembuatan akun oleh admin (POST /api/users). */
function validateCreateUser(body) {
  const source = body && typeof body === 'object' ? body : {};
  const errors = [];

  const name = source.name !== undefined && source.name !== null ? String(source.name).trim() : '';
  if (name.length < 3) {
    errors.push({ field: 'name', message: 'Nama minimal 3 karakter' });
  } else if (name.length > 100) {
    errors.push({ field: 'name', message: 'Nama maksimal 100 karakter' });
  }

  const email = source.email !== undefined && source.email !== null
    ? String(source.email).trim().toLowerCase()
    : '';
  if (!EMAIL_PATTERN.test(email)) {
    errors.push({ field: 'email', message: 'Format email tidak valid' });
  }

  const password = source.password !== undefined && source.password !== null
    ? String(source.password)
    : '';
  if (password.length < 8) {
    errors.push({ field: 'password', message: 'Password minimal 8 karakter' });
  } else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    errors.push({ field: 'password', message: 'Password harus memuat huruf dan angka' });
  }

  const role = String(source.role || 'USER').trim().toUpperCase();
  if (!ROLES.includes(role)) {
    errors.push({ field: 'role', message: 'Peran harus ADMIN atau USER' });
  }

  const phone = source.phone === undefined || source.phone === null
    ? ''
    : String(source.phone).trim();
  if (phone.length > 25) {
    errors.push({ field: 'phone', message: 'Nomor telepon maksimal 25 karakter' });
  }

  const bio = source.bio === undefined || source.bio === null ? '' : String(source.bio).trim();
  if (bio.length > 500) {
    errors.push({ field: 'bio', message: 'Bio maksimal 500 karakter' });
  }

  if (errors.length > 0) {
    throw ApiError.badRequest('Data pengguna belum valid', errors);
  }

  return { name, email, password, role, phone: phone || null, bio: bio || null };
}

/**
 * Validasi payload update akun oleh admin (PUT /api/users/:id).
 * Hanya kolom yang dikirim yang diubah. Nilai null/kosong pada phone/bio
 * menghapus isi kolom tersebut.
 */
function validateUpdateUser(body) {
  const source = body && typeof body === 'object' ? body : {};
  const data = {};

  if (source.name !== undefined) {
    const name = source.name === null ? '' : String(source.name).trim();
    if (name.length < 3) throw ApiError.badRequest('Nama minimal 3 karakter');
    if (name.length > 100) throw ApiError.badRequest('Nama maksimal 100 karakter');
    data.name = name;
  }

  if (source.email !== undefined) {
    const email = source.email === null ? '' : String(source.email).trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) throw ApiError.badRequest('Format email tidak valid');
    data.email = email;
  }

  if (source.phone !== undefined) {
    const phone = source.phone === null ? '' : String(source.phone).trim();
    if (phone.length > 25) throw ApiError.badRequest('Nomor telepon maksimal 25 karakter');
    data.phone = phone || null;
  }

  if (source.bio !== undefined) {
    const bio = source.bio === null ? '' : String(source.bio).trim();
    if (bio.length > 500) throw ApiError.badRequest('Bio maksimal 500 karakter');
    data.bio = bio || null;
  }

  if (source.role !== undefined) {
    const role = String(source.role).trim().toUpperCase();
    if (!ROLES.includes(role)) throw ApiError.badRequest('Peran harus ADMIN atau USER');
    data.role = role;
  }

  if (source.isActive !== undefined) {
    const value = source.isActive;
    if (value === true || value === 'true' || value === 1 || value === '1') {
      data.isActive = true;
    } else if (value === false || value === 'false' || value === 0 || value === '0') {
      data.isActive = false;
    } else {
      throw ApiError.badRequest('Nilai isActive tidak valid');
    }
  }

  if (source.password !== undefined) {
    const password = source.password === null ? '' : String(source.password);
    if (password.length < 8) throw ApiError.badRequest('Password minimal 8 karakter');
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      throw ApiError.badRequest('Password harus memuat huruf dan angka');
    }
    data.password = password;
  }

  return data;
}

module.exports = { validateCreateUser, validateUpdateUser };
