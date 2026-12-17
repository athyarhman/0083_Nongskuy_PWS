'use strict';

const { asyncHandler } = require('../utils/asyncHandler');
const { ApiError } = require('../utils/ApiError');
const { ok, created, noContent, paginationMeta } = require('../utils/response');
const { intQuery, stringQuery, readCoordinate } = require('../utils/query');
const { toCafeResponse } = require('../utils/serializers');
const { validateCafeBody } = require('../validators/cafe.validator');
const cafeService = require('../services/cafe.service');

/** GET /api/cafes */
const list = asyncHandler(async (req, res) => {
  const page = intQuery(req.query.page, 1, 1, 10_000);
  const limit = intQuery(req.query.limit, 10, 1, 100);
  const search = stringQuery(req.query.q);
  const district = stringQuery(req.query.district);
  const priceRange = stringQuery(req.query.priceRange);
  const sort = (stringQuery(req.query.sort) || 'name').toLowerCase();
  const coords = readCoordinate(req.query);

  const { rows, total } = await cafeService.listCafes({
    page,
    limit,
    search,
    district,
    priceRange,
    sort,
    coords,
  });

  return ok(
    res,
    rows.map((cafe) => toCafeResponse(cafe)),
    'Daftar kafe berhasil dimuat',
    paginationMeta({ page, limit, total }),
  );
});

/** GET /api/cafes/nearby */
const nearby = asyncHandler(async (req, res) => {
  const coords = readCoordinate(req.query);
  if (!coords) {
    throw ApiError.badRequest(
      'Parameter lat dan lng wajib dikirim dengan nilai yang valid',
    );
  }
  const radiusKm = Number.parseFloat(req.query.radiusKm) || 25;
  const limit = intQuery(req.query.limit, 20, 1, 50);

  const rows = await cafeService.nearbyCafes({
    lat: coords.lat,
    lng: coords.lng,
    radiusKm,
    limit,
  });

  return ok(
    res,
    rows.map((cafe) => toCafeResponse(cafe)),
    `Kafe dalam radius ${radiusKm} km berhasil dimuat`,
    { radiusKm, origin: coords },
  );
});

/** GET /api/cafes/:id */
const detail = asyncHandler(async (req, res) => {
  const coords = readCoordinate(req.query);
  const cafe = await cafeService.getCafeById(req.params.id, coords);
  return ok(res, toCafeResponse(cafe), 'Detail kafe berhasil dimuat');
});

/** POST /api/cafes (ADMIN) */
const create = asyncHandler(async (req, res) => {
  const data = validateCafeBody(req.body);
  const cafe = await cafeService.createCafe(data, req.user.id);
  return created(res, toCafeResponse(cafe), 'Kafe berhasil ditambahkan');
});

/** PUT /api/cafes/:id (ADMIN) */
const update = asyncHandler(async (req, res) => {
  const data = validateCafeBody(req.body, { partial: true });
  const cafe = await cafeService.updateCafe(req.params.id, data);
  return ok(res, toCafeResponse(cafe), 'Kafe berhasil diperbarui');
});

/** DELETE /api/cafes/:id (ADMIN) */
const remove = asyncHandler(async (req, res) => {
  await cafeService.deleteCafe(req.params.id);
  return noContent(res, 'Kafe berhasil dihapus');
});

module.exports = { list, nearby, detail, create, update, remove };
