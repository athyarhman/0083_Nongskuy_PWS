'use strict';

const express = require('express');
const planController = require('../controllers/plan.controller');
const { authenticate, optionalAuth } = require('../middleware/auth.middleware');

const router = express.Router();

// --- CRUD rencana nongkrong ---
router.get('/', optionalAuth, planController.list);
router.post('/', authenticate, planController.create);
router.get('/:id', optionalAuth, planController.detail);
router.put('/:id', authenticate, planController.update);
router.delete('/:id', authenticate, planController.remove);
router.patch('/:id/status', authenticate, planController.updateStatus);

// --- Peserta rencana nongkrong ---
router.get('/:id/participants', authenticate, planController.listParticipants);
router.post('/:id/participants', authenticate, planController.join);
router.patch(
  '/:id/participants/:participantId',
  authenticate,
  planController.updateParticipantStatus,
);
router.delete(
  '/:id/participants/:participantId',
  authenticate,
  planController.removeParticipant,
);

module.exports = router;
