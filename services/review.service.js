'use strict';

const { Op } = require('sequelize');
const { Sequelize, Review, Cafe, User } = require('../models');
const { ApiError } = require('../utils/ApiError');

const reviewIncludes = [
  { model: Cafe, as: 'cafe', attributes: ['name'] },
  { model: User, as: 'user', attributes: ['name', 'avatarUrl'] },
];

function buildSearchWhere(cafeId, search) {
  if (!search) return { cafeId };
  const term = `%${search}%`;
  return {
    cafeId,
    [Op.or]: [
      { comment: { [Op.iLike]: term } },
      { '$user.name$': { [Op.iLike]: term } },
    ],
  };
}

/**
 * Menghitung ulang rating_avg dan rating_count sebuah kafe langsung dari
 * tabel reviews. Dipanggil setiap kali ulasan dibuat, diubah, atau dihapus.
 */
async function recalculateCafeRating(cafeId) {
  const stats = await Review.findOne({
    attributes: [
      [Sequelize.fn('ROUND', Sequelize.fn('AVG', Sequelize.col('rating')), 2), 'average'],
      [Sequelize.fn('COUNT', Sequelize.col('id')), 'total'],
    ],
    where: { cafeId },
    raw: true,
  });

  const ratingAvg = stats && stats.average !== null ? Number(stats.average) : 0;
  const ratingCount = stats ? Number(stats.total) : 0;

  await Cafe.update({ ratingAvg, ratingCount }, { where: { id: cafeId } });
}

/** Daftar ulasan sebuah kafe + pencarian komentar/nama + rata-rata. */
async function listCafeReviews(cafeId, { page, limit, search }) {
  const where = buildSearchWhere(cafeId, search);
  const offset = (page - 1) * limit;

  const [listResult, averageRow] = await Promise.all([
    Review.findAndCountAll({
      where,
      include: reviewIncludes,
      order: [['createdAt', 'DESC']],
      limit,
      offset,
      distinct: true,
      subQuery: false,
    }),
    Review.findOne({
      attributes: [
        [Sequelize.fn('ROUND', Sequelize.fn('AVG', Sequelize.col('rating')), 2), 'average'],
      ],
      where,
      include: search
        ? [{ model: User, as: 'user', attributes: [], required: true }]
        : [],
      raw: true,
    }),
  ]);

  const averageRating =
    averageRow && averageRow.average !== null ? Number(averageRow.average) : 0;

  return { rows: listResult.rows, total: listResult.count, averageRating };
}

/** Ulasan milik pengguna yang sedang login. */
async function listMyReviews(userId, { page, limit }) {
  const { rows, count } = await Review.findAndCountAll({
    where: { userId },
    include: reviewIncludes,
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
    distinct: true,
    subQuery: false,
  });
  return { rows, total: count };
}

async function getReviewById(id) {
  return Review.findByPk(id, { include: reviewIncludes, subQuery: false });
}

/**
 * Menambahkan ulasan (satu pengguna hanya boleh satu ulasan per kafe),
 * lalu menghitung ulang rating kafe.
 */
async function createReview(cafeId, userId, data) {
  const cafe = await Cafe.findByPk(cafeId);
  if (!cafe) {
    throw ApiError.notFound('Kafe tidak ditemukan');
  }

  const duplicate = await Review.findOne({ where: { cafeId, userId } });
  if (duplicate) {
    throw ApiError.conflict(
      'Anda sudah memberi ulasan untuk kafe ini. Silakan ubah ulasan lama.',
    );
  }

  const review = await Review.create({
    cafeId,
    userId,
    planId: data.planId,
    rating: data.rating,
    comment: data.comment,
  });

  await recalculateCafeRating(cafeId);
  return getReviewById(review.id);
}

/** Pemilik ulasan atau ADMIN boleh mengubah ulasan. */
async function updateReview(id, user, data) {
  const review = await Review.findByPk(id);
  if (!review) {
    throw ApiError.notFound('Ulasan tidak ditemukan');
  }
  if (Number(review.userId) !== user.id && user.role !== 'ADMIN') {
    throw ApiError.forbidden('Anda hanya dapat mengubah ulasan milik sendiri');
  }

  await review.update({ rating: data.rating, comment: data.comment });
  await recalculateCafeRating(review.cafeId);
  return getReviewById(review.id);
}

/** Pemilik ulasan atau ADMIN boleh menghapus ulasan. */
async function deleteReview(id, user) {
  const review = await Review.findByPk(id);
  if (!review) {
    throw ApiError.notFound('Ulasan tidak ditemukan');
  }
  if (Number(review.userId) !== user.id && user.role !== 'ADMIN') {
    throw ApiError.forbidden('Anda hanya dapat menghapus ulasan milik sendiri');
  }

  const { cafeId } = review;
  await review.destroy();
  await recalculateCafeRating(cafeId);
}

module.exports = {
  recalculateCafeRating,
  listCafeReviews,
  listMyReviews,
  createReview,
  updateReview,
  deleteReview,
};
