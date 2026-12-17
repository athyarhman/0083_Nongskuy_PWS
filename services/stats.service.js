'use strict';

const { Sequelize, User, Cafe, Review, HangoutPlan, PlanParticipant } = require('../models');

/**
 * Ringkasan angka untuk dasbor admin:
 * jumlah entitas, sebaran status rencana, lima kafe rating tertinggi,
 * dan lima rencana terbaru.
 */
async function getSummary() {
  const [
    totalUsers,
    totalCafes,
    totalPlans,
    totalReviews,
    pendingRequests,
    statuses,
    topCafes,
    recentPlans,
  ] = await Promise.all([
    User.count(),
    Cafe.count(),
    HangoutPlan.count(),
    Review.count(),
    PlanParticipant.count({ where: { status: 'PENDING' } }),
    HangoutPlan.findAll({
      attributes: ['status', [Sequelize.fn('COUNT', Sequelize.col('id')), 'total']],
      group: ['status'],
      order: [['status', 'ASC']],
      raw: true,
    }),
    Cafe.findAll({
      attributes: [
        'id',
        'name',
        'district',
        'ratingAvg',
        'ratingCount',
        [
          Sequelize.literal(
            '(SELECT COUNT(*)::int FROM hangout_plans p WHERE p.cafe_id = "Cafe"."id")',
          ),
          'plan_count',
        ],
      ],
      order: [
        ['ratingAvg', 'DESC'],
        ['ratingCount', 'DESC'],
      ],
      limit: 5,
      raw: true,
    }),
    HangoutPlan.findAll({
      attributes: ['id', 'title', 'scheduledAt', 'status'],
      include: [
        { model: Cafe, as: 'cafe', attributes: ['name'] },
        { model: User, as: 'host', attributes: ['name'] },
      ],
      order: [['createdAt', 'DESC']],
      limit: 5,
      subQuery: false,
    }),
  ]);

  return {
    summary: {
      total_users: totalUsers,
      total_cafes: totalCafes,
      total_plans: totalPlans,
      total_reviews: totalReviews,
      pending_requests: pendingRequests,
    },
    plansByStatus: statuses.map((row) => ({
      status: row.status,
      total: Number(row.total),
    })),
    topCafes: topCafes.map((row) => ({
      id: Number(row.id),
      name: row.name,
      district: row.district,
      ratingAvg: Number(row.ratingAvg),
      ratingCount: Number(row.ratingCount),
      planCount: Number(row.plan_count),
    })),
    recentPlans: recentPlans.map((plan) => {
      const row = plan.get({ plain: true });
      return {
        id: Number(row.id),
        title: row.title,
        scheduledAt: row.scheduledAt,
        status: row.status,
        cafeName: row.cafe ? row.cafe.name : null,
        hostName: row.host ? row.host.name : null,
      };
    }),
  };
}

module.exports = { getSummary };
