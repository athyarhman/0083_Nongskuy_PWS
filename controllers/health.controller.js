'use strict';

const { QueryTypes } = require('sequelize');
const { sequelize } = require('../models');
const { asyncHandler } = require('../utils/asyncHandler');
const { ok } = require('../utils/response');

/** GET /api/health — status server sekaligus bukti koneksi database. */
const check = asyncHandler(async (req, res) => {
  const [row] = await sequelize.query('SELECT NOW() AS now', { type: QueryTypes.SELECT });
  return ok(res, { status: 'up', database: 'connected', time: row.now }, 'Server sehat');
});

module.exports = { check };
