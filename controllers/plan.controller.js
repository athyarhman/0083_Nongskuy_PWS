'use strict';

const { asyncHandler } = require('../utils/asyncHandler');
const { ApiError } = require('../utils/ApiError');
const { ok, created, noContent, paginationMeta } = require('../utils/response');
const { intQuery, stringQuery, boolQuery, readCoordinate } = require('../utils/query');
const { toPlanResponse, toParticipantResponse } = require('../utils/serializers');
const {
  validatePlanBody,
  validatePlanStatus,
  validateParticipantStatus,
} = require('../validators/plan.validator');
const planService = require('../services/plan.service');

function readOptionalId(value) {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

/** GET /api/plans */
const list = asyncHandler(async (req, res) => {
  const page = intQuery(req.query.page, 1, 1, 10_000);
  const limit = intQuery(req.query.limit, 10, 1, 100);
  const viewerId = req.user ? req.user.id : 0;

  const { rows, total } = await planService.listPlans({
    viewerId,
    page,
    limit,
    search: stringQuery(req.query.q),
    status: stringQuery(req.query.status),
    cafeId: readOptionalId(req.query.cafeId),
    hostId: readOptionalId(req.query.hostId),
    mine: boolQuery(req.query.mine),
    joined: boolQuery(req.query.joined),
    upcoming: boolQuery(req.query.upcoming),
    sort: (stringQuery(req.query.sort) || 'soonest').toLowerCase(),
    coords: readCoordinate(req.query),
  });

  return ok(
    res,
    rows.map((plan) => toPlanResponse(plan)),
    'Daftar rencana nongkrong berhasil dimuat',
    paginationMeta({ page, limit, total }),
  );
});

/** GET /api/plans/:id */
const detail = asyncHandler(async (req, res) => {
  const viewerId = req.user ? req.user.id : 0;
  const plan = await planService.getPlanById(req.params.id, viewerId, readCoordinate(req.query));
  return ok(res, toPlanResponse(plan), 'Detail rencana berhasil dimuat');
});

/** POST /api/plans */
const create = asyncHandler(async (req, res) => {
  const data = validatePlanBody(req.body);
  const plan = await planService.createPlan(data, req.user.id, readCoordinate(req.query));
  return created(res, toPlanResponse(plan), 'Rencana nongkrong berhasil dibuat');
});

/** PUT /api/plans/:id */
const update = asyncHandler(async (req, res) => {
  const data = validatePlanBody(req.body, { partial: true });
  const plan = await planService.updatePlan(
    req.params.id,
    data,
    req.user,
    readCoordinate(req.query),
  );
  return ok(res, toPlanResponse(plan), 'Rencana nongkrong berhasil diperbarui');
});

/** DELETE /api/plans/:id */
const remove = asyncHandler(async (req, res) => {
  await planService.deletePlan(req.params.id, req.user);
  return noContent(res, 'Rencana nongkrong berhasil dihapus');
});

/** PATCH /api/plans/:id/status */
const updateStatus = asyncHandler(async (req, res) => {
  const status = validatePlanStatus(req.body && req.body.status);
  const result = await planService.updatePlanStatus(req.params.id, status, req.user);
  return ok(res, result, 'Status rencana berhasil diperbarui');
});

/** GET /api/plans/:id/participants */
const listParticipants = asyncHandler(async (req, res) => {
  const { rows, canManage } = await planService.listParticipants(req.params.id, req.user);
  return ok(
    res,
    rows.map((participant) => toParticipantResponse(participant)),
    'Daftar peserta berhasil dimuat',
    { canManage },
  );
});

/** POST /api/plans/:id/participants */
const join = asyncHandler(async (req, res) => {
  const note = req.body ? req.body.note : null;
  const participant = await planService.joinPlan(req.params.id, req.user.id, note);
  return created(
    res,
    toParticipantResponse(participant),
    'Permintaan bergabung berhasil dikirim',
  );
});

/** PATCH /api/plans/:id/participants/:participantId */
const updateParticipantStatus = asyncHandler(async (req, res) => {
  const status = validateParticipantStatus(req.body && req.body.status);
  const participant = await planService.updateParticipantStatus(
    req.params.id,
    req.params.participantId,
    status,
    req.user,
  );
  return ok(
    res,
    toParticipantResponse(participant),
    status === 'APPROVED' ? 'Peserta berhasil disetujui' : 'Permintaan peserta ditolak',
  );
});

/** DELETE /api/plans/:id/participants/:participantId */
const removeParticipant = asyncHandler(async (req, res) => {
  await planService.removeParticipant(req.params.id, req.params.participantId, req.user);
  return noContent(res, 'Peserta berhasil dikeluarkan dari rencana');
});

module.exports = {
  list,
  detail,
  create,
  update,
  remove,
  updateStatus,
  listParticipants,
  join,
  updateParticipantStatus,
  removeParticipant,
};
