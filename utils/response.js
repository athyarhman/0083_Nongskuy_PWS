'use strict';

/**
 * Format respons API yang seragam:
 *   { success: true, message, data, meta? }
 * sehingga klien (Android/Postman/Swagger) cukup memiliki satu pembungkus.
 */

function ok(res, data = null, message = 'OK', meta = undefined) {
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.status(200).json(body);
}

function created(res, data = null, message = 'Data berhasil dibuat') {
  return res.status(201).json({ success: true, message, data });
}

/** Penghapusan tetap dibalas 200 dengan data null (kontrak aplikasi Android). */
function noContent(res, message = 'Data berhasil dihapus') {
  return res.status(200).json({ success: true, message, data: null });
}

function paginationMeta({ page, limit, total }) {
  const totalPages = limit > 0 ? Math.ceil(total / limit) : 0;
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

module.exports = { ok, created, noContent, paginationMeta };
