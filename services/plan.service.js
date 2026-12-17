'use strict';

const { Op } = require('sequelize');
const {
  Sequelize,
  sequelize,
  HangoutPlan,
  Cafe,
  User,
  PlanParticipant,
} = require('../models');
const { ApiError } = require('../utils/ApiError');
const { PLAN_STATUSES } = require('../validators/plan.validator');

const PLAN_ALIAS = '"HangoutPlan"';

/** Join standar rencana: data kafe + host (tanpa kolom sensitif). */
const planIncludes = [
  {
    model: Cafe,
    as: 'cafe',
    attributes: ['name', 'address', 'photoUrl', 'latitude', 'longitude', 'facilities'],
  },
  {
    model: User,
    as: 'host',
    attributes: ['name', 'avatarUrl'],
  },
];

/** Join standar peserta: profil publik pengguna + rencana & kafe asalnya. */
const participantIncludes = [
  {
    model: User,
    as: 'user',
    attributes: ['id', 'name', 'email', 'avatarUrl', 'bio'],
  },
  {
    model: HangoutPlan,
    as: 'plan',
    attributes: ['id', 'title', 'scheduledAt'],
    include: [{ model: Cafe, as: 'cafe', attributes: ['name'] }],
  },
];

/** Ekspresi Haversine (km) antara kafe rencana dan koordinat pengguna. */
function planDistanceLiteral(lat, lng) {
  const latValue = Number(lat);
  const lngValue = Number(lng);
  return Sequelize.literal(`(6371 * ACOS(GREATEST(-1.0, LEAST(1.0,
    COS(RADIANS(${latValue})) * COS(RADIANS("cafe"."latitude")) *
    COS(RADIANS("cafe"."longitude") - RADIANS(${lngValue})) +
    SIN(RADIANS(${latValue})) * SIN(RADIANS("cafe"."latitude"))
  ))))`);
}

/**
 * Atribut tambahan rencana yang dihitung di basis data:
 * jumlah peserta APPROVED, status host bagi penonton, status keikutsertaan
 * penonton, dan jarak (opsional).
 */
function planAttributes(viewerId, coords) {
  const viewer = Number(viewerId) || 0;
  const include = [
    [
      Sequelize.literal(
        `(SELECT COUNT(*)::int FROM plan_participants pp WHERE pp.plan_id = ${PLAN_ALIAS}."id" AND pp.status = 'APPROVED')`,
      ),
      'approved_count',
    ],
    [Sequelize.literal(`(${PLAN_ALIAS}."host_id" = ${viewer})`), 'is_host'],
    [
      Sequelize.literal(
        `(SELECT pp2.status FROM plan_participants pp2 WHERE pp2.plan_id = ${PLAN_ALIAS}."id" AND pp2.user_id = ${viewer} LIMIT 1)`,
      ),
      'my_participant_status',
    ],
  ];
  if (coords) {
    include.push([planDistanceLiteral(coords.lat, coords.lng), 'distance_km']);
  }
  return { include };
}

/**
 * Daftar rencana nongkrong dengan pencarian (judul/deskripsi/nama kafe),
 * filter status/kafe/host/milik sendiri/yang diikuti/mendatang, pengurutan
 * (soonest|newest|distance|popular), dan paginasi.
 */
async function listPlans({
  viewerId = 0,
  page,
  limit,
  search,
  status,
  cafeId,
  hostId,
  mine,
  joined,
  upcoming,
  sort,
  coords,
}) {
  const viewer = Number(viewerId) || 0;
  const conditions = [];

  if (search) {
    const term = `%${search}%`;
    conditions.push({
      [Op.or]: [
        { title: { [Op.iLike]: term } },
        { description: { [Op.iLike]: term } },
        { '$cafe.name$': { [Op.iLike]: term } },
      ],
    });
  }
  if (status) {
    const normalized = status.toUpperCase();
    if (!PLAN_STATUSES.includes(normalized)) {
      throw ApiError.badRequest(`Status harus salah satu dari: ${PLAN_STATUSES.join(', ')}`);
    }
    conditions.push({ status: normalized });
  }
  if (cafeId) conditions.push({ cafeId });
  if (hostId) conditions.push({ hostId });
  if (mine) conditions.push({ hostId: viewer });
  if (joined) {
    conditions.push(
      Sequelize.literal(
        `EXISTS (SELECT 1 FROM plan_participants pj WHERE pj.plan_id = ${PLAN_ALIAS}."id" AND pj.user_id = ${viewer} AND pj.status IN ('PENDING', 'APPROVED'))`,
      ),
    );
  }
  if (upcoming) {
    conditions.push(Sequelize.literal(`${PLAN_ALIAS}."scheduled_at" >= NOW()`));
  }

  const where = conditions.length > 0 ? { [Op.and]: conditions } : {};

  let order;
  switch (sort) {
    case 'newest':
      order = [['createdAt', 'DESC']];
      break;
    case 'distance':
      order = coords
        ? [[Sequelize.literal('"distance_km"'), 'ASC']]
        : [['scheduledAt', 'ASC']];
      break;
    case 'popular':
      order = [
        [Sequelize.literal('"approved_count"'), 'DESC'],
        ['scheduledAt', 'ASC'],
      ];
      break;
    default:
      order = [['scheduledAt', 'ASC']];
  }

  const { rows, count } = await HangoutPlan.findAndCountAll({
    where,
    include: planIncludes,
    attributes: planAttributes(viewer, coords),
    order,
    limit,
    offset: (page - 1) * limit,
    subQuery: false,
    distinct: true,
  });

  return { rows, total: count };
}

/** Detail satu rencana lengkap dengan data kafe, host, dan status penonton. */
async function getPlanById(id, viewerId = 0, coords = null) {
  const plan = await HangoutPlan.findOne({
    where: { id },
    include: planIncludes,
    attributes: planAttributes(viewerId, coords),
    subQuery: false,
  });
  if (!plan) {
    throw ApiError.notFound('Rencana nongkrong tidak ditemukan');
  }
  return plan;
}

async function createPlan(data, hostId, coords) {
  const cafe = await Cafe.findByPk(data.cafeId);
  if (!cafe) {
    throw ApiError.badRequest('Kafe yang dipilih tidak ditemukan');
  }

  const plan = await HangoutPlan.create({
    title: data.title,
    description: data.description ?? null,
    hostId,
    cafeId: data.cafeId,
    scheduledAt: data.scheduledAt,
    maxParticipants: data.maxParticipants,
    status: 'OPEN',
    genderPreference: data.genderPreference || 'ANY',
  });

  return getPlanById(plan.id, hostId, coords);
}

/** Hanya host pemilik rencana atau ADMIN yang boleh mengubah. */
async function updatePlan(id, data, user, coords) {
  const plan = await HangoutPlan.findByPk(id);
  if (!plan) {
    throw ApiError.notFound('Rencana nongkrong tidak ditemukan');
  }
  if (Number(plan.hostId) !== user.id && user.role !== 'ADMIN') {
    throw ApiError.forbidden('Hanya pembuat rencana yang boleh mengubah data ini');
  }
  if (Object.keys(data).length === 0) {
    throw ApiError.badRequest('Tidak ada data yang diubah');
  }

  if (data.cafeId) {
    const cafe = await Cafe.findByPk(data.cafeId);
    if (!cafe) {
      throw ApiError.badRequest('Kafe yang dipilih tidak ditemukan');
    }
  }

  await plan.update(data);
  return getPlanById(id, user.id, coords);
}

async function deletePlan(id, user) {
  const plan = await HangoutPlan.findByPk(id);
  if (!plan) {
    throw ApiError.notFound('Rencana nongkrong tidak ditemukan');
  }
  if (Number(plan.hostId) !== user.id && user.role !== 'ADMIN') {
    throw ApiError.forbidden('Hanya pembuat rencana yang boleh menghapus data ini');
  }
  await plan.destroy();
}

async function updatePlanStatus(id, status, user) {
  const plan = await HangoutPlan.findByPk(id);
  if (!plan) {
    throw ApiError.notFound('Rencana nongkrong tidak ditemukan');
  }
  if (Number(plan.hostId) !== user.id && user.role !== 'ADMIN') {
    throw ApiError.forbidden('Hanya pembuat rencana yang boleh mengubah status');
  }
  await plan.update({ status });
  return { id: Number(id), status };
}

/** Host/ADMIN melihat semua pengaju; pengguna lain hanya peserta APPROVED. */
async function listParticipants(planId, user) {
  const plan = await HangoutPlan.findByPk(planId, { attributes: ['id', 'hostId'] });
  if (!plan) {
    throw ApiError.notFound('Rencana nongkrong tidak ditemukan');
  }
  const canManage = Number(plan.hostId) === user.id || user.role === 'ADMIN';

  const where = { planId: plan.id };
  if (!canManage) where.status = 'APPROVED';

  const rows = await PlanParticipant.findAll({
    where,
    include: participantIncludes,
    order: [
      [
        Sequelize.literal(
          `CASE WHEN "PlanParticipant"."status" = 'PENDING' THEN 0 ELSE 1 END`,
        ),
        'ASC',
      ],
      ['joinedAt', 'ASC'],
    ],
    subQuery: false,
  });

  return { rows, canManage };
}

async function getParticipantById(id) {
  return PlanParticipant.findByPk(id, { include: participantIncludes, subQuery: false });
}

/**
 * Mengajukan diri ikut rencana. Seluruh pemeriksaan kuota dijalankan dalam
 * satu transaksi dengan SELECT ... FOR UPDATE pada baris rencana sehingga dua
 * pengajuan/persetujuan bersamaan tidak dapat melampaui kuota.
 * Pengguna yang pernah ditolak/keluar dapat mengajukan ulang (baris dihidupkan
 * kembali menjadi PENDING).
 */
async function joinPlan(planId, userId, rawNote) {
  const note = rawNote ? String(rawNote).slice(0, 255) : null;

  const participantId = await sequelize.transaction(async (transaction) => {
    const plan = await HangoutPlan.findByPk(planId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!plan) {
      throw ApiError.notFound('Rencana nongkrong tidak ditemukan');
    }
    if (Number(plan.hostId) === userId) {
      throw ApiError.badRequest('Anda adalah pembuat rencana ini');
    }
    if (plan.status !== 'OPEN') {
      throw ApiError.badRequest(
        `Rencana ini sudah berstatus ${plan.status} sehingga tidak bisa diikuti`,
      );
    }

    const existing = await PlanParticipant.findOne({
      where: { planId: plan.id, userId },
      transaction,
    });
    if (existing && ['PENDING', 'APPROVED'].includes(existing.status)) {
      throw ApiError.conflict('Anda sudah mengajukan diri pada rencana ini');
    }

    const approvedCount = await PlanParticipant.count({
      where: { planId: plan.id, status: 'APPROVED' },
      transaction,
    });
    if (approvedCount >= plan.maxParticipants) {
      throw ApiError.conflict('Kuota rencana ini sudah penuh');
    }

    let participant;
    if (existing) {
      participant = await existing.update(
        { status: 'PENDING', note, joinedAt: new Date() },
        { transaction },
      );
    } else {
      participant = await PlanParticipant.create(
        {
          planId: plan.id,
          userId,
          status: 'PENDING',
          note,
          joinedAt: new Date(),
        },
        { transaction },
      );
    }
    return participant.id;
  });

  return getParticipantById(participantId);
}

/**
 * Host/ADMIN menyetujui atau menolak permintaan bergabung, lalu menyinkronkan
 * status rencana OPEN <-> FULL sesuai jumlah peserta APPROVED.
 */
async function updateParticipantStatus(planId, participantId, status, user) {
  await sequelize.transaction(async (transaction) => {
    const plan = await HangoutPlan.findByPk(planId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!plan) {
      throw ApiError.notFound('Rencana nongkrong tidak ditemukan');
    }
    if (Number(plan.hostId) !== user.id && user.role !== 'ADMIN') {
      throw ApiError.forbidden('Hanya pembuat rencana yang boleh menyetujui peserta');
    }

    const participant = await PlanParticipant.findOne({
      where: { id: participantId, planId: plan.id },
      transaction,
    });
    if (!participant) {
      throw ApiError.notFound('Peserta tidak ditemukan pada rencana ini');
    }

    if (status === 'APPROVED') {
      const approvedCount = await PlanParticipant.count({
        where: { planId: plan.id, status: 'APPROVED' },
        transaction,
      });
      if (approvedCount >= plan.maxParticipants) {
        throw ApiError.conflict('Kuota peserta sudah penuh, tidak bisa menyetujui lagi');
      }
    }

    await participant.update({ status }, { transaction });

    const finalCount = await PlanParticipant.count({
      where: { planId: plan.id, status: 'APPROVED' },
      transaction,
    });
    if (plan.status === 'OPEN' && finalCount >= plan.maxParticipants) {
      await plan.update({ status: 'FULL' }, { transaction });
    } else if (plan.status === 'FULL' && finalCount < plan.maxParticipants) {
      await plan.update({ status: 'OPEN' }, { transaction });
    }
  });

  return getParticipantById(participantId);
}

/**
 * Peserta dapat keluar sendiri; host atau ADMIN dapat mengeluarkan peserta.
 * Bila rencana FULL dan kuota kembali tersedia, status menjadi OPEN.
 */
async function removeParticipant(planId, participantId, user) {
  await sequelize.transaction(async (transaction) => {
    const plan = await HangoutPlan.findByPk(planId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!plan) {
      throw ApiError.notFound('Rencana nongkrong tidak ditemukan');
    }

    const participant = await PlanParticipant.findOne({
      where: { id: participantId, planId: plan.id },
      transaction,
    });
    if (!participant) {
      throw ApiError.notFound('Peserta tidak ditemukan pada rencana ini');
    }

    const isSelf = Number(participant.userId) === user.id;
    const canManage = Number(plan.hostId) === user.id || user.role === 'ADMIN';
    if (!isSelf && !canManage) {
      throw ApiError.forbidden('Anda tidak berhak mengeluarkan peserta ini');
    }

    await participant.destroy({ transaction });

    const finalCount = await PlanParticipant.count({
      where: { planId: plan.id, status: 'APPROVED' },
      transaction,
    });
    if (plan.status === 'FULL' && finalCount < plan.maxParticipants) {
      await plan.update({ status: 'OPEN' }, { transaction });
    }
  });
}

module.exports = {
  listPlans,
  getPlanById,
  createPlan,
  updatePlan,
  deletePlan,
  updatePlanStatus,
  listParticipants,
  joinPlan,
  updateParticipantStatus,
  removeParticipant,
};
