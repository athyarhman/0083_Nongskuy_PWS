'use strict';

const { ApiError } = require('./ApiError');

const DEFAULT_MESSAGE = 'Data yang dikirim belum lengkap atau tidak valid';

/**
 * Validator ringan berbasis skema untuk body request.
 *
 * Contoh:
 *   const data = validate(req.body, {
 *     name: { type: 'string', required: true, min: 3, max: 100, label: 'Nama' },
 *     email: { type: 'email', required: true },
 *     rating: { type: 'int', min: 1, max: 5 },
 *   });
 *
 * Nilai yang dikembalikan sudah dikonversi (trim, Number, Date, uppercase enum)
 * sehingga controller tidak perlu parsing manual. Bila ada kesalahan, dilempar
 * ApiError 400 berisi daftar { field, message } per kolom.
 */
function validate(source, schema, { message = DEFAULT_MESSAGE } = {}) {
  const result = {};
  const details = [];
  const body = source && typeof source === 'object' ? source : {};

  for (const [field, rule] of Object.entries(schema)) {
    const raw = body[field];
    const label = rule.label || field;
    const isEmpty =
      raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '');

    if (isEmpty) {
      if (rule.required) {
        details.push({ field, message: `${label} wajib diisi` });
      } else if (rule.default !== undefined) {
        result[field] = rule.default;
      }
      continue;
    }

    switch (rule.type) {
      case 'email': {
        const value = String(raw).trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
          details.push({ field, message: 'Format email tidak valid' });
          break;
        }
        result[field] = value;
        break;
      }
      case 'string': {
        const value = String(raw).trim();
        if (rule.min && value.length < rule.min) {
          details.push({ field, message: `${label} minimal ${rule.min} karakter` });
          break;
        }
        if (rule.max && value.length > rule.max) {
          details.push({ field, message: `${label} maksimal ${rule.max} karakter` });
          break;
        }
        result[field] = value;
        break;
      }
      case 'password': {
        const value = String(raw);
        const minLength = rule.min || 8;
        if (value.length < minLength) {
          details.push({ field, message: `${label} minimal ${minLength} karakter` });
          break;
        }
        if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
          details.push({ field, message: `${label} harus memuat huruf dan angka` });
          break;
        }
        result[field] = value;
        break;
      }
      case 'int': {
        const value = Number(raw);
        if (!Number.isInteger(value)) {
          details.push({ field, message: `${label} harus bilangan bulat` });
          break;
        }
        if (rule.min !== undefined && value < rule.min) {
          details.push({ field, message: `${label} minimal ${rule.min}` });
          break;
        }
        if (rule.max !== undefined && value > rule.max) {
          details.push({ field, message: `${label} maksimal ${rule.max}` });
          break;
        }
        result[field] = value;
        break;
      }
      case 'float': {
        const value = Number(raw);
        if (!Number.isFinite(value)) {
          details.push({ field, message: `${label} harus berupa angka` });
          break;
        }
        if (rule.min !== undefined && value < rule.min) {
          details.push({ field, message: `${label} minimal ${rule.min}` });
          break;
        }
        if (rule.max !== undefined && value > rule.max) {
          details.push({ field, message: `${label} maksimal ${rule.max}` });
          break;
        }
        result[field] = value;
        break;
      }
      case 'enum': {
        const value = String(raw).trim().toUpperCase();
        if (!rule.values.includes(value)) {
          details.push({
            field,
            message: `${label} harus salah satu dari: ${rule.values.join(', ')}`,
          });
          break;
        }
        result[field] = value;
        break;
      }
      case 'datetime': {
        const value = new Date(raw);
        if (Number.isNaN(value.getTime())) {
          details.push({ field, message: `${label} bukan tanggal yang valid` });
          break;
        }
        result[field] = value;
        break;
      }
      case 'array': {
        if (!Array.isArray(raw)) {
          details.push({ field, message: `${label} harus berupa array` });
          break;
        }
        result[field] = raw;
        break;
      }
      case 'boolean': {
        result[field] = raw;
        break;
      }
      default:
        result[field] = raw;
    }
  }

  if (details.length > 0) {
    throw ApiError.badRequest(message, details);
  }
  return result;
}

module.exports = { validate, DEFAULT_MESSAGE };
