'use strict';

const { ApiError } = require('../utils/ApiError');

const PRICE_RANGES = ['MURAH', 'SEDANG', 'MAHAL'];
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Memvalidasi payload kafe untuk create (requireCore=true) maupun update
 * parsial (requireCore=false). Nilai fasilitas diubah menjadi teks dipisah
 * koma agar sesuai kolom `facilities`.
 */
function validateCafeBody(body, { partial = false } = {}) {
  const source = body && typeof body === 'object' ? body : {};
  const requireCore = !partial;
  const data = {};
  const errors = [];

  const name = source.name !== undefined ? String(source.name).trim() : undefined;
  if (requireCore && !name) {
    errors.push({ field: 'name', message: 'Nama kafe wajib diisi' });
  }
  if (name !== undefined) {
    if (name.length < 3) {
      errors.push({ field: 'name', message: 'Nama kafe minimal 3 karakter' });
    } else if (name.length > 150) {
      errors.push({ field: 'name', message: 'Nama kafe maksimal 150 karakter' });
    } else {
      data.name = name;
    }
  }

  const address = source.address !== undefined ? String(source.address).trim() : undefined;
  if (requireCore && !address) {
    errors.push({ field: 'address', message: 'Alamat wajib diisi' });
  }
  if (address !== undefined && address) {
    data.address = address;
  }

  const latitude = source.latitude !== undefined ? Number(source.latitude) : undefined;
  if (latitude !== undefined) {
    if (!Number.isFinite(latitude) || Math.abs(latitude) > 90) {
      errors.push({
        field: 'latitude',
        message: 'Latitude harus angka antara -90 dan 90',
      });
    } else {
      data.latitude = latitude;
    }
  } else if (requireCore) {
    errors.push({ field: 'latitude', message: 'Latitude wajib diisi' });
  }

  const longitude = source.longitude !== undefined ? Number(source.longitude) : undefined;
  if (longitude !== undefined) {
    if (!Number.isFinite(longitude) || Math.abs(longitude) > 180) {
      errors.push({
        field: 'longitude',
        message: 'Longitude harus angka antara -180 dan 180',
      });
    } else {
      data.longitude = longitude;
    }
  } else if (requireCore) {
    errors.push({ field: 'longitude', message: 'Longitude wajib diisi' });
  }

  if (source.priceRange !== undefined) {
    const priceRange = String(source.priceRange).trim().toUpperCase();
    if (!PRICE_RANGES.includes(priceRange)) {
      errors.push({
        field: 'priceRange',
        message: 'Rentang harga harus MURAH, SEDANG, atau MAHAL',
      });
    } else {
      data.priceRange = priceRange;
    }
  }

  if (source.district !== undefined) {
    const district = source.district === null ? '' : String(source.district).trim();
    if (district.length > 80) {
      errors.push({ field: 'district', message: 'Kecamatan maksimal 80 karakter' });
    } else {
      data.district = district || null;
    }
  }
  if (source.description !== undefined) {
    data.description = source.description === null ? null : String(source.description).trim() || null;
  }
  if (source.photoUrl !== undefined) {
    data.photoUrl = source.photoUrl === null ? null : String(source.photoUrl).trim() || null;
  }

  for (const field of ['openTime', 'closeTime']) {
    if (source[field] !== undefined) {
      const value = source[field] === null ? '' : String(source[field]).trim();
      if (value === '') {
        data[field] = null;
      } else if (!TIME_PATTERN.test(value)) {
        errors.push({ field, message: `${field} harus berformat HH:mm` });
      } else {
        data[field] = value;
      }
    }
  }

  if (source.facilities !== undefined) {
    if (!Array.isArray(source.facilities)) {
      errors.push({ field: 'facilities', message: 'Fasilitas harus berupa array' });
    } else {
      data.facilities = source.facilities
        .map((item) => String(item).trim())
        .filter(Boolean)
        .join(',');
    }
  }

  if (errors.length > 0) {
    throw ApiError.badRequest('Data kafe belum valid', errors);
  }
  return data;
}

module.exports = { validateCafeBody, PRICE_RANGES };
