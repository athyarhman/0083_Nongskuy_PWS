'use strict';

const { asyncHandler } = require('../utils/asyncHandler');
const { ok, created, noContent, paginationMeta } = require('../utils/response');
const { intQuery, stringQuery } = require('../utils/query');
const { toReviewResponse } = require('../utils/serializers');
const { validateReviewBody } = require('../validators/review.validator');
const reviewService = require('../services/review.service');

/** GET /api/cafes/:id/reviews */
const listCafeReviews = asyncHandler(async (req, res) => {
  const page = intQuery(req.query.page, 1, 1, 10_000);
  const limit = intQuery(req.query.limit, 20, 1, 100);
  const search = stringQuery(req.query.q);

  const { rows, total, averageRating } = await reviewService.listCafeReviews(
    req.params.id,
    { page, limit, search },
  );

  return ok(
    res,
    rows.map((review) => toReviewResponse(review)),
    'Daftar ulasan berhasil dimuat',
    { ...paginationMeta({ page, limit, total }), averageRating },
  );
});

/** POST /api/cafes/:id/reviews */
const createCafeReview = asyncHandler(async (req, res) => {
  const data = validateReviewBody(req.body);
  const review = await reviewService.createReview(req.params.id, req.user.id, data);
  return created(res, toReviewResponse(review), 'Ulasan berhasil dikirim');
});

/** GET /api/reviews/me */
const listMyReviews = asyncHandler(async (req, res) => {
  const page = intQuery(req.query.page, 1, 1, 10_000);
  const limit = intQuery(req.query.limit, 20, 1, 100);

  const { rows, total } = await reviewService.listMyReviews(req.user.id, { page, limit });
  return ok(
    res,
    rows.map((review) => toReviewResponse(review)),
    'Ulasan saya berhasil dimuat',
    paginationMeta({ page, limit, total }),
  );
});

/** PUT /api/reviews/:id */
const update = asyncHandler(async (req, res) => {
  const data = validateReviewBody(req.body);
  const review = await reviewService.updateReview(req.params.id, req.user, data);
  return ok(res, toReviewResponse(review), 'Ulasan berhasil diperbarui');
});

/** DELETE /api/reviews/:id */
const remove = asyncHandler(async (req, res) => {
  await reviewService.deleteReview(req.params.id, req.user);
  return noContent(res, 'Ulasan berhasil dihapus');
});

module.exports = {
  listCafeReviews,
  createCafeReview,
  listMyReviews,
  update,
  remove,
};
