'use strict';

const express = require('express');

const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const cafeRoutes = require('./cafe.routes');
const planRoutes = require('./plan.routes');
const reviewRoutes = require('./review.routes');
const statsRoutes = require('./stats.routes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/cafes', cafeRoutes);
router.use('/plans', planRoutes);
router.use('/reviews', reviewRoutes);
router.use('/stats', statsRoutes);

module.exports = router;
