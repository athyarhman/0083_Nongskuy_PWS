'use strict';

const express = require('express');
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { upload } = require('../middleware/upload.middleware');

const router = express.Router();

// --- Endpoint publik ---
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);

// --- Endpoint wajib login (Bearer access token) ---
router.get('/me', authenticate, authController.me);
router.patch('/me', authenticate, authController.updateMe);
router.post(
  '/me/avatar',
  authenticate,
  upload.single('avatar'),
  authController.uploadAvatar,
);
router.post('/change-password', authenticate, authController.changePassword);

module.exports = router;
