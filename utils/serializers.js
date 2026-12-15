'use strict';

/**
 * Pemetaan model/instance Sequelize menjadi bentuk JSON yang dipakai API.
 * Semua id dan angka dinormalisasi karena PostgreSQL mengembalikan BIGINT
 * dan DECIMAL sebagai string.
 */

function toPlain(row) {
  if (!row) return null;
  return typeof row.get === 'function' ? row.get({ plain: true }) : row;
}

/** Memotong nilai TIME PostgreSQL ('08:00:00') menjadi 'HH:mm'. */
function toHourMinute(value) {
  if (!value) return null;
  return String(value).slice(0, 5);
}

/** Kolom `facilities` disimpan sebagai teks dipisah koma di database. */
function toFacilityList(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function toNumberOrNull(value) {
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/** Kolom sensitif seperti passwordHash tidak pernah keluar dari fungsi ini. */
function toUserResponse(user, { includeActive = false } = {}) {
  const row = toPlain(user);
  if (!row) return null;
  const result = {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    phone: row.phone || null,
    bio: row.bio || null,
    avatarUrl: row.avatarUrl || null,
    role: row.role,
    createdAt: row.createdAt,
  };
  if (includeActive) result.isActive = Boolean(row.isActive);
  return result;
}

function toCafeResponse(cafe, distanceKm = undefined) {
  const row = toPlain(cafe);
  if (!row) return null;
  const rawDistance = distanceKm !== undefined ? distanceKm : row.distance_km;
  return {
    id: Number(row.id),
    name: row.name,
    address: row.address,
    district: row.district || null,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    priceRange: row.priceRange,
    openTime: toHourMinute(row.openTime),
    closeTime: toHourMinute(row.closeTime),
    facilities: toFacilityList(row.facilities),
    description: row.description || null,
    photoUrl: row.photoUrl || null,
    ratingAvg: Number(row.ratingAvg || 0),
    ratingCount: Number(row.ratingCount || 0),
    distanceKm: toNumberOrNull(rawDistance),
    createdBy: row.createdBy ? Number(row.createdBy) : null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toPlanResponse(plan) {
  const row = toPlain(plan);
  if (!row) return null;
  const cafe = row.cafe || {};
  const host = row.host || {};
  const isHost = row.is_host === true || row.is_host === 't' || row.is_host === 'true';
  const rawDistance = row.distance_km !== undefined ? row.distance_km : row.distanceKm;
  return {
    id: Number(row.id),
    title: row.title,
    description: row.description || null,
    scheduledAt: row.scheduledAt,
    maxParticipants: Number(row.maxParticipants),
    approvedCount: Number(row.approved_count || 0),
    status: row.status,
    genderPreference: row.genderPreference || 'ANY',
    hostId: Number(row.hostId),
    hostName: host.name || null,
    hostAvatarUrl: host.avatarUrl || null,
    hostRating: toNumberOrNull(row.host_rating),
    cafeId: Number(row.cafeId),
    cafeName: cafe.name || null,
    cafeAddress: cafe.address || null,
    cafePhotoUrl: cafe.photoUrl || null,
    cafeLatitude: toNumberOrNull(cafe.latitude),
    cafeLongitude: toNumberOrNull(cafe.longitude),
    cafeFacilities: toFacilityList(cafe.facilities),
    distanceKm: toNumberOrNull(rawDistance),
    isHost,
    myParticipantStatus: row.my_participant_status || null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toParticipantResponse(participant) {
  const row = toPlain(participant);
  if (!row) return null;
  const user = row.user || {};
  const plan = row.plan || {};
  const cafe = plan.cafe || {};
  return {
    id: Number(row.id),
    planId: Number(row.planId),
    planTitle: plan.title || null,
    planScheduledAt: plan.scheduledAt || null,
    cafeName: cafe.name || null,
    userId: Number(row.userId),
    userName: user.name || null,
    userEmail: user.email || null,
    userAvatarUrl: user.avatarUrl || null,
    userBio: user.bio || null,
    status: row.status,
    note: row.note || null,
    joinedAt: row.joinedAt,
  };
}

function toReviewResponse(review) {
  const row = toPlain(review);
  if (!row) return null;
  const user = row.user || {};
  const cafe = row.cafe || {};
  return {
    id: Number(row.id),
    cafeId: Number(row.cafeId),
    cafeName: cafe.name || null,
    planId: row.planId ? Number(row.planId) : null,
    userId: Number(row.userId),
    userName: user.name || null,
    userAvatarUrl: user.avatarUrl || null,
    rating: Number(row.rating),
    comment: row.comment || null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

module.exports = {
  toPlain,
  toHourMinute,
  toFacilityList,
  toUserResponse,
  toCafeResponse,
  toPlanResponse,
  toParticipantResponse,
  toReviewResponse,
};
