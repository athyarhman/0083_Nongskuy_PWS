'use strict';

const { Op } = require('sequelize');
const { User } = require('../models');
const { ApiError } = require('../utils/ApiError');
const { hashPassword } = require('../utils/security');
const { toUserResponse } = require('../utils/serializers');
const { validateCreateUser, validateUpdateUser } = require('../validators/user.validator');
const authService = require('./auth.service');

/**
 * Daftar pengguna untuk admin: pencarian nama/email, filter peran,
 * dan paginasi. Kolom isActive disertakan pada endpoint admin.
 */
async function listUsers({ page, limit, search, role }) {
  const conditions = [];
  if (search) {
    conditions.push({
      [Op.or]: [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ],
    });
  }
  if (role) {
    conditions.push({ role: role.toUpperCase() });
  }
  const where = conditions.length > 0 ? { [Op.and]: conditions } : {};

  const { rows, count } = await User.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });

  return {
    rows: rows.map((user) => toUserResponse(user, { includeActive: true })),
    total: count,
  };
}

async function getUserById(id) {
  const user = await User.findByPk(id);
  if (!user) {
    throw ApiError.notFound('Pengguna tidak ditemukan');
  }
  return toUserResponse(user, { includeActive: true });
}

/** Admin membuat akun baru (boleh berperan ADMIN maupun USER). */
async function createUser(body) {
  const data = validateCreateUser(body);

  const duplicate = await User.findOne({ where: { email: data.email } });
  if (duplicate) {
    throw ApiError.conflict('Email sudah terdaftar');
  }

  const user = await User.create({
    name: data.name,
    email: data.email,
    passwordHash: await hashPassword(data.password),
    phone: data.phone,
    bio: data.bio,
    role: data.role,
  });
  return toUserResponse(user);
}

/**
 * Admin mengubah data pengguna. Bila akun dinonaktifkan, seluruh refresh
 * token milik pengguna tersebut dicabut agar tidak bisa memperpanjang sesi.
 */
async function updateUser(id, body) {
  const user = await User.findByPk(id);
  if (!user) {
    throw ApiError.notFound('Pengguna tidak ditemukan');
  }

  const data = validateUpdateUser(body);
  if (Object.keys(data).length === 0) {
    throw ApiError.badRequest('Tidak ada data yang diubah');
  }

  if (data.email && data.email !== user.email) {
    const duplicate = await User.findOne({
      where: { email: data.email, id: { [Op.ne]: user.id } },
    });
    if (duplicate) {
      throw ApiError.conflict('Email sudah dipakai pengguna lain');
    }
  }

  const { password, ...fields } = data;
  if (password) {
    fields.passwordHash = await hashPassword(password);
  }

  await user.update(fields);

  if (fields.isActive === false) {
    await authService.revokeAllSessions(user.id);
  }

  return toUserResponse(user);
}

/** Admin menghapus akun pengguna, kecuali akunnya sendiri. */
async function deleteUser(id, actor) {
  if (Number(id) === actor.id) {
    throw ApiError.badRequest('Anda tidak dapat menghapus akun sendiri');
  }
  const deleted = await User.destroy({ where: { id } });
  if (deleted === 0) {
    throw ApiError.notFound('Pengguna tidak ditemukan');
  }
}

module.exports = { listUsers, getUserById, createUser, updateUser, deleteUser };
