'use strict';

const { ApiError } = require('../utils/ApiError');

const PLAN_STATUSES = ['OPEN', 'FULL', 'CANCELLED', 'COMPLETED'];
const GENDER_PREFERENCES = ['ANY', 'PRIA', 'WANITA'];
const SCHEDULE_TOLERANCE_MS = 60_000;

/**
 * Memvalidasi payload rencana nongkrong untuk create (partial=false) dan
 * update parsial (partial=true). Toleransi 60 detik diberikan pada jadwal
 * yang baru dibuat agar tidak tertolak karena selisih jam perangkat.
 */
function validatePlanBody(body, { partial = false } = {}) {
  const source = body && typeof body === 'object' ? body : {};
  const data = {};
  const errors = [];

  if (source.title !== undefined || !partial) {
    const title = source.title === undefined || source.title === null ? '' : String(source.title).trim();
    if (title.length < 5) {
      errors.push({ field: 'title', message: 'Judul minimal 5 karakter' });
    } else if (title.length > 150) {
      errors.push({ field: 'title', message: 'Judul maksimal 150 karakter' });
    } else {
      data.title = title;
    }
  }

  if (source.description !== undefined) {
    data.description = source.description === null ? null : String(source.description).trim() || null;
  }

  if (source.cafeId !== undefined || !partial) {
    const cafeId = Number(source.cafeId);
    if (!Number.isInteger(cafeId) || cafeId <= 0) {
      errors.push({ field: 'cafeId', message: 'Kafe wajib dipilih' });
    } else {
      data.cafeId = cafeId;
    }
  }

  if (source.scheduledAt !== undefined || !partial) {
    const scheduledAt = new Date(source.scheduledAt);
    if (source.scheduledAt === undefined || source.scheduledAt === null || Number.isNaN(scheduledAt.getTime())) {
      errors.push({
        field: 'scheduledAt',
        message: 'Tanggal dan jam wajib diisi dengan format valid',
      });
    } else if (!partial && scheduledAt.getTime() < Date.now() - SCHEDULE_TOLERANCE_MS) {
      errors.push({ field: 'scheduledAt', message: 'Jadwal nongkrong tidak boleh di masa lalu' });
    } else {
      data.scheduledAt = scheduledAt;
    }
  }

  if (source.maxParticipants !== undefined || !partial) {
    const maxParticipants = Number(source.maxParticipants);
    if (!Number.isInteger(maxParticipants) || maxParticipants < 2 || maxParticipants > 20) {
      errors.push({ field: 'maxParticipants', message: 'Jumlah peserta harus 2 sampai 20' });
    } else {
      data.maxParticipants = maxParticipants;
    }
  }

  if (source.genderPreference !== undefined) {
    const genderPreference = String(source.genderPreference).trim().toUpperCase();
    if (!GENDER_PREFERENCES.includes(genderPreference)) {
      errors.push({ field: 'genderPreference', message: 'Preferensi gender tidak dikenal' });
    } else {
      data.genderPreference = genderPreference;
    }
  }

  if (source.status !== undefined) {
    const status = String(source.status).trim().toUpperCase();
    if (!PLAN_STATUSES.includes(status)) {
      errors.push({
        field: 'status',
        message: `Status harus salah satu dari: ${PLAN_STATUSES.join(', ')}`,
      });
    } else {
      data.status = status;
    }
  }

  if (errors.length > 0) {
    throw ApiError.badRequest('Data rencana belum valid', errors);
  }
  return data;
}

/** Validasi status pada PATCH /api/plans/:id/status. */
function validatePlanStatus(rawStatus) {
  const status = String(rawStatus || '').trim().toUpperCase();
  if (!PLAN_STATUSES.includes(status)) {
    throw ApiError.badRequest(`Status harus salah satu dari: ${PLAN_STATUSES.join(', ')}`);
  }
  return status;
}

/** Validasi status pada PATCH /api/plans/:id/participants/:participantId. */
function validateParticipantStatus(rawStatus) {
  const status = String(rawStatus || '').trim().toUpperCase();
  if (!['APPROVED', 'REJECTED'].includes(status)) {
    throw ApiError.badRequest('Status harus APPROVED atau REJECTED');
  }
  return status;
}

module.exports = {
  validatePlanBody,
  validatePlanStatus,
  validateParticipantStatus,
  PLAN_STATUSES,
  GENDER_PREFERENCES,
};
