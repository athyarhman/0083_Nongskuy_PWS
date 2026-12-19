'use strict';

const express = require('express');
const reviewController = require('../controllers/review.controller');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

// Seluruh endpoint ulasan milik pengguna wajib login.
router.get('/me', authenticate, reviewController.listMyReviews);
router.put('/:id', authenticate, reviewController.update);
router.delete('/:id', authenticate, reviewController.remove);

module.exports = router;
