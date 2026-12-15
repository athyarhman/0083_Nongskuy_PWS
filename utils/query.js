'use strict';

/** Membaca query integer dengan batas aman (fallback bila bukan angka). */
function intQuery(value, fallback, min, max) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

/** Membaca query string, mengembalikan null bila kosong. */
function stringQuery(value) {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  return trimmed === '' ? null : trimmed;
}

/** Mengubah '?mine=true' atau '?mine=1' menjadi boolean. */
function boolQuery(value) {
  return value === true || value === 'true' || value === '1';
}

/**
 * Membaca koordinat pengguna dari query string (?lat=&lng=).
 * Mengembalikan null bila tidak dikirim atau di luar rentang valid.
 * Koordinat hanya dipakai saat permintaan berlangsung dan tidak disimpan.
 */
function readCoordinate(source) {
  const lat = Number.parseFloat(source && source.lat);
  const lng = Number.parseFloat(source && source.lng);
  const valid =
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;
  return valid ? { lat, lng } : null;
}

module.exports = { intQuery, stringQuery, boolQuery, readCoordinate };
