'use strict';

const { asyncHandler } = require('../utils/asyncHandler');
const { ok, created, noContent, paginationMeta } = require('../utils/response');
const { intQuery, stringQuery } = require('../utils/query');
const userService = require('../services/user.service');

/** GET /api/users (ADMIN) */
const list = asyncHandler(async (req, res) => {
  const page = intQuery(req.query.page, 1, 1, 10_000);
  const limit = intQuery(req.query.limit, 10, 1, 100);
  const search = stringQuery(req.query.q);
  const role = stringQuery(req.query.role);

  const { rows, total } = await userService.listUsers({ page, limit, search, role });
  return ok(
    res,
    rows,
    'Daftar pengguna berhasil dimuat',
    paginationMeta({ page, limit, total }),
  );
});

/** GET /api/users/:id (ADMIN) */
const detail = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  return ok(res, user, 'Detail pengguna dimuat');
});

/** POST /api/users (ADMIN) */
const create = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.body);
  return created(res, user, 'Akun pengguna berhasil dibuat');
});

/** PUT /api/users/:id (ADMIN) */
const update = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body);
  return ok(res, user, 'Data pengguna berhasil diperbarui');
});

/** DELETE /api/users/:id (ADMIN, tidak boleh menghapus akun sendiri) */
const remove = asyncHandler(async (req, res) => {
  await userService.deleteUser(req.params.id, req.user);
  return noContent(res, 'Akun pengguna berhasil dihapus');
});

module.exports = { list, detail, create, update, remove };
