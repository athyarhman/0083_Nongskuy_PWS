'use strict';

const express = require('express');
const cafeController = require('../controllers/cafe.controller');
const reviewController = require('../controllers/review.controller');
const { authenticate, optionalAuth } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

// --- Ulasan sebuah kafe (didaftarkan lebih dulu daripada /:id) ---
router.get('/:id/reviews', optionalAuth, reviewController.listCafeReviews);
router.post('/:id/reviews', authenticate, reviewController.createCafeReview);

// --- Kafe ---
router.get('/nearby', cafeController.nearby);
router.get('/', cafeController.list);
router.get('/:id', cafeController.detail);

// --- Kelola kafe (khusus ADMIN) ---
router.post('/', authenticate, requireRole('ADMIN'), cafeController.create);
router.put('/:id', authenticate, requireRole('ADMIN'), cafeController.update);
router.delete('/:id', authenticate, requireRole('ADMIN'), cafeController.remove);

module.exports = router;
