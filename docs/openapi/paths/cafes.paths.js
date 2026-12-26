'use strict';

const { success, error, jsonBody, param, queryParam } = require('../helpers');

const bearer = [{ bearerAuth: [] }];
const optionalBearer = [{}, { bearerAuth: [] }];

function cafeQueryParams() {
  return [
    param('PageParam'),
    param('LimitParam'),
    queryParam('q', 'Cari pada nama, alamat, atau kecamatan kafe.', { type: 'string' }, 'kopi'),
    queryParam('district', 'Filter kecamatan (tidak peka huruf besar/kecil).', { type: 'string' }, 'Sleman'),
    queryParam('priceRange', 'Filter rentang harga.', { type: 'string', enum: ['MURAH', 'SEDANG', 'MAHAL'] }, 'SEDANG'),
    queryParam('sort', 'Urutan hasil. `distance` membutuhkan `lat` & `lng` (tanpa itu jatuh ke `name`).', {
      type: 'string',
      enum: ['name', 'distance', 'rating', 'newest'],
      default: 'name',
    }, 'rating'),
    queryParam('lat', 'Lintang pengguna (-90..90) untuk menghitung `distanceKm`.', { type: 'number', minimum: -90, maximum: 90 }, -7.7829),
    queryParam('lng', 'Bujur pengguna (-180..180) untuk menghitung `distanceKm`.', { type: 'number', minimum: -180, maximum: 180 }, 110.3671),
  ];
}

module.exports = {
  '/api/cafes': {
    get: {
      tags: ['Cafes'],
      summary: 'Daftar kafe (pencarian, filter, urutan, paginasi)',
      description:
        'Endpoint publik. Pencarian `q` mencocokkan nama/alamat/kecamatan. Bila `lat` & `lng` dikirim, ' +
        'setiap kafe menyertakan `distanceKm` dan pengurutan `distance` dihitung dengan rumus Haversine di database.',
      security: [],
      parameters: cafeQueryParams(),
      responses: {
        200: success('CafeListEnvelope', 'Daftar kafe berhasil dimuat'),
        500: error('ServerError'),
      },
    },
    post: {
      tags: ['Cafes'],
      summary: 'Tambah kafe baru (ADMIN)',
      description: 'Khusus ADMIN. `priceRange` default `MURAH` bila tidak dikirim.',
      security: bearer,
      requestBody: jsonBody('CafeRequest', {
        name: 'Kafe Baru Yogyakarta',
        address: 'Jl. Contoh No. 10, Yogyakarta',
        district: 'Kota Yogyakarta',
        latitude: -7.79,
        longitude: 110.36,
        priceRange: 'SEDANG',
        openTime: '08:00',
        closeTime: '22:00',
        facilities: ['WiFi', 'Parkir'],
        description: 'Kafe nyaman untuk nongkrong.',
      }),
      responses: {
        201: success('CafeEnvelope', 'Kafe berhasil ditambahkan'),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        500: error('ServerError'),
      },
    },
  },

  '/api/cafes/nearby': {
    get: {
      tags: ['Cafes'],
      summary: 'Kafe dalam radius tertentu dari posisi pengguna',
      description:
        'Endpoint publik berbasis lokasi. Mengembalikan kafe dengan jarak ≤ `radiusKm` dari `lat`/`lng`, ' +
        'diurutkan dari yang terdekat. Default radius 25 km, limit 20 (maksimal 50).',
      security: [],
      parameters: [
        queryParam('lat', 'Lintang pengguna (-90..90). **Wajib**.', { type: 'number', minimum: -90, maximum: 90 }, -7.7829),
        queryParam('lng', 'Bujur pengguna (-180..180). **Wajib**.', { type: 'number', minimum: -180, maximum: 180 }, 110.3671),
        queryParam('radiusKm', 'Radius pencarian dalam kilometer (default 25).', { type: 'number', minimum: 0, default: 25 }, 30),
        queryParam('limit', 'Jumlah maksimal hasil (default 20, maksimal 50).', { type: 'integer', minimum: 1, maximum: 50, default: 20 }, 5),
      ],
      responses: {
        200: success(
          'NearbyCafeListEnvelope',
          'Kafe dalam radius 30 km berhasil dimuat (contoh untuk ?lat=-7.7829&lng=110.3671&radiusKm=30&limit=5)',
        ),
        400: error('BadRequest'),
        500: error('ServerError'),
      },
    },
  },

  '/api/cafes/{id}': {
    get: {
      tags: ['Cafes'],
      summary: 'Detail satu kafe',
      description: 'Endpoint publik. Sertakan `lat` & `lng` untuk mendapatkan `distanceKm`.',
      security: [],
      parameters: [
        param('IdParam'),
        queryParam('lat', 'Lintang pengguna (-90..90), opsional.', { type: 'number', minimum: -90, maximum: 90 }, -7.7829),
        queryParam('lng', 'Bujur pengguna (-180..180), opsional.', { type: 'number', minimum: -180, maximum: 180 }, 110.3671),
      ],
      responses: {
        200: success('CafeEnvelope', 'Detail kafe berhasil dimuat'),
        400: error('BadRequest'),
        404: error('NotFound'),
        500: error('ServerError'),
      },
    },
    put: {
      tags: ['Cafes'],
      summary: 'Perbarui data kafe (ADMIN)',
      description: 'Khusus ADMIN. Update parsial: hanya field yang dikirim yang diubah (minimal satu field).',
      security: bearer,
      parameters: [param('IdParam')],
      requestBody: jsonBody('CafeUpdateRequest', {
        name: 'Kafe Baru (diubah)',
        priceRange: 'MAHAL',
      }),
      responses: {
        200: success('CafeEnvelope', 'Kafe berhasil diperbarui'),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        500: error('ServerError'),
      },
    },
    delete: {
      tags: ['Cafes'],
      summary: 'Hapus kafe (ADMIN)',
      description:
        'Khusus ADMIN. Menghapus kafe juga menghapus rencana nongkrong dan ulasan terkait (ON DELETE CASCADE).',
      security: bearer,
      parameters: [param('IdParam')],
      responses: {
        200: success('MessageEnvelope', 'Kafe berhasil dihapus'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        500: error('ServerError'),
      },
    },
  },

  '/api/cafes/{id}/reviews': {
    get: {
      tags: ['Reviews'],
      summary: 'Daftar ulasan sebuah kafe',
      description:
        'Endpoint publik (token opsional). Mendukung pencarian `q` pada komentar atau nama pengulas. ' +
        '`meta.averageRating` dihitung dari hasil filter yang sama.',
      security: optionalBearer,
      parameters: [
        param('IdParam'),
        param('PageParam'),
        queryParam('limit', 'Jumlah ulasan per halaman (default 20, maksimal 100).', { type: 'integer', minimum: 1, maximum: 100, default: 20 }, 20),
        queryParam('q', 'Cari pada komentar atau nama pengulas.', { type: 'string' }, 'kopi'),
      ],
      responses: {
        200: success('ReviewListEnvelope', 'Daftar ulasan berhasil dimuat'),
        400: error('BadRequest'),
        500: error('ServerError'),
      },
    },
    post: {
      tags: ['Reviews'],
      summary: 'Kirim ulasan untuk sebuah kafe',
      description:
        'Wajib login. Satu pengguna hanya boleh punya satu ulasan per kafe (409 bila sudah ada). ' +
        'Setelah dibuat, `ratingAvg` dan `ratingCount` kafe dihitung ulang dari tabel reviews.',
      security: bearer,
      parameters: [param('IdParam')],
      requestBody: jsonBody('ReviewRequest', {
        rating: 5,
        comment: 'Tempatnya nyaman dan kopinya enak.',
      }),
      responses: {
        201: success('ReviewEnvelope', 'Ulasan berhasil dikirim'),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        409: error('Conflict'),
        500: error('ServerError'),
      },
    },
  },
};
