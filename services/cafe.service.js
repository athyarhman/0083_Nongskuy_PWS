'use strict';

const { Op } = require('sequelize');
const { Sequelize, Cafe } = require('../models');
const { ApiError } = require('../utils/ApiError');

const CAFE_ALIAS = '"Cafe"';

/**
 * Ekspresi SQL Haversine (kilometer) antara kafe dan koordinat pengguna.
 * Perhitungan dilakukan di basis data (sesuai SRS) agar pengurutan jarak
 * tetap akurat untuk seluruh baris, bukan hanya halaman yang dimuat.
 * Nilai lat/lng sudah divalidasi numerik sehingga aman disisipkan.
 */
function cafeDistanceLiteral(lat, lng) {
  const latValue = Number(lat);
  const lngValue = Number(lng);
  return Sequelize.literal(`(6371 * ACOS(GREATEST(-1.0, LEAST(1.0,
    COS(RADIANS(${latValue})) * COS(RADIANS(${CAFE_ALIAS}."latitude")) *
    COS(RADIANS(${CAFE_ALIAS}."longitude") - RADIANS(${lngValue})) +
    SIN(RADIANS(${latValue})) * SIN(RADIANS(${CAFE_ALIAS}."latitude"))
  ))))`);
}

/**
 * Daftar kafe dengan pencarian (nama/alamat/kecamatan), filter kecamatan &
 * rentang harga, pengurutan (name|distance|rating|newest), dan paginasi.
 */
async function listCafes({ page, limit, search, district, priceRange, sort, coords }) {
  const conditions = [];

  if (search) {
    const term = `%${search}%`;
    conditions.push({
      [Op.or]: [
        { name: { [Op.iLike]: term } },
        { address: { [Op.iLike]: term } },
        { district: { [Op.iLike]: term } },
      ],
    });
  }
  if (district) {
    conditions.push({ district: { [Op.iLike]: district } });
  }
  if (priceRange) {
    conditions.push({ priceRange: priceRange.toUpperCase() });
  }

  const where = conditions.length > 0 ? { [Op.and]: conditions } : {};
  const distance = coords ? cafeDistanceLiteral(coords.lat, coords.lng) : null;
  const attributes = distance ? { include: [[distance, 'distance_km']] } : undefined;

  let order;
  switch (sort) {
    case 'distance':
      order = coords
        ? [[Sequelize.literal('"distance_km"'), 'ASC']]
        : [['name', 'ASC']];
      break;
    case 'rating':
      order = [
        ['ratingAvg', 'DESC'],
        ['ratingCount', 'DESC'],
      ];
      break;
    case 'newest':
      order = [['createdAt', 'DESC']];
      break;
    default:
      order = [['name', 'ASC']];
  }

  const [rows, total] = await Promise.all([
    Cafe.findAll({ where, attributes, order, limit, offset: (page - 1) * limit }),
    Cafe.count({ where }),
  ]);

  return { rows, total };
}

/**
 * Kafe dalam radius tertentu dari posisi pengguna, diurutkan dari yang
 * terdekat. Rumus Haversine yang sama dipakai di klausa WHERE & SELECT.
 */
async function nearbyCafes({ lat, lng, radiusKm, limit }) {
  const distance = cafeDistanceLiteral(lat, lng);
  return Cafe.findAll({
    attributes: { include: [[distance, 'distance_km']] },
    where: Sequelize.where(Sequelize.literal(distance), { [Op.lte]: Number(radiusKm) }),
    order: [[Sequelize.literal('"distance_km"'), 'ASC']],
    limit,
  });
}

async function getCafeById(id, coords) {
  const attributes = coords
    ? { include: [[cafeDistanceLiteral(coords.lat, coords.lng), 'distance_km']] }
    : undefined;
  const cafe = await Cafe.findByPk(id, { attributes });
  if (!cafe) {
    throw ApiError.notFound('Kafe tidak ditemukan');
  }
  return cafe;
}

async function createCafe(data, adminId) {
  return Cafe.create({
    name: data.name,
    address: data.address,
    district: data.district ?? null,
    latitude: data.latitude,
    longitude: data.longitude,
    priceRange: data.priceRange || 'MURAH',
    openTime: data.openTime ?? null,
    closeTime: data.closeTime ?? null,
    facilities: data.facilities ?? null,
    description: data.description ?? null,
    photoUrl: data.photoUrl ?? null,
    createdBy: adminId,
  });
}

async function updateCafe(id, data) {
  const cafe = await Cafe.findByPk(id);
  if (!cafe) {
    throw ApiError.notFound('Kafe tidak ditemukan');
  }
  if (Object.keys(data).length === 0) {
    throw ApiError.badRequest('Tidak ada data yang diubah');
  }
  await cafe.update(data);
  return cafe;
}

async function deleteCafe(id) {
  const deleted = await Cafe.destroy({ where: { id } });
  if (deleted === 0) {
    throw ApiError.notFound('Kafe tidak ditemukan');
  }
}

module.exports = {
  listCafes,
  nearbyCafes,
  getCafeById,
  createCafe,
  updateCafe,
  deleteCafe,
};
