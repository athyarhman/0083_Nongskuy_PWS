'use strict';

const express = require('express');
const statsController = require('../controllers/stats.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

/** GET /api/stats/summary (ADMIN) */
router.get('/summary', authenticate, requireRole('ADMIN'), statsController.summary);

module.exports = router;
