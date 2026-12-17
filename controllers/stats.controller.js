'use strict';

const { asyncHandler } = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const statsService = require('../services/stats.service');

/** GET /api/stats/summary (ADMIN) */
const summary = asyncHandler(async (req, res) => {
  const data = await statsService.getSummary();
  return ok(res, data, 'Ringkasan dasbor berhasil dimuat');
});

module.exports = { summary };
