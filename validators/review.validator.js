'use strict';

const { ApiError } = require('../utils/ApiError');

/** Memvalidasi payload ulasan: rating bilangan bulat 1–5, komentar ≤ 500 karakter. */
function validateReviewBody(body) {
  const source = body && typeof body === 'object' ? body : {};
  const errors = [];

  const rating = Number(source.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.push({ field: 'rating', message: 'Rating harus bilangan bulat 1 sampai 5' });
  }

  const comment = source.comment !== undefined && source.comment !== null
    ? String(source.comment).trim()
    : '';
  if (comment.length > 500) {
    errors.push({ field: 'comment', message: 'Komentar maksimal 500 karakter' });
  }

  let planId = null;
  if (source.planId !== undefined && source.planId !== null && source.planId !== '') {
    planId = Number(source.planId);
    if (!Number.isInteger(planId) || planId <= 0) {
      errors.push({ field: 'planId', message: 'Rencana yang dipilih tidak valid' });
      planId = null;
    }
  }

  if (errors.length > 0) {
    throw ApiError.badRequest('Data ulasan belum valid', errors);
  }

  return { rating, comment: comment || null, planId };
}

module.exports = { validateReviewBody };
