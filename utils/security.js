'use strict';

const crypto = require('crypto');
const bcrypt = require('bcryptjs');

/** Jumlah putaran bcrypt sesuai SRS (10 putaran). */
const SALT_ROUNDS = 10;

/** Meng-hash password dengan bcrypt. */
async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

/** Membandingkan password plain dengan hash tersimpan. */
async function verifyPassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}

/**
 * Refresh token disimpan dalam bentuk hash SHA-256 sehingga isi tabel
 * tidak bisa dipakai langsung bila database bocor.
 */
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/** Token acak (jti / nama berkas) dari sumber kriptografi aman. */
function randomToken(bytes = 48) {
  return crypto.randomBytes(bytes).toString('hex');
}

module.exports = { hashPassword, verifyPassword, hashToken, randomToken };
