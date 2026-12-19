'use strict';

const express = require('express');
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

// Seluruh endpoint manajemen pengguna hanya untuk ADMIN.
router.use(authenticate, requireRole('ADMIN'));

router.get('/', userController.list);
router.post('/', userController.create);
router.get('/:id', userController.detail);
router.put('/:id', userController.update);
router.delete('/:id', userController.remove);

module.exports = router;
