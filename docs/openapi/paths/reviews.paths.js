'use strict';

const { success, error, jsonBody, param, queryParam } = require('../helpers');

const bearer = [{ bearerAuth: [] }];

module.exports = {
  '/api/reviews/me': {
    get: {
      tags: ['Reviews'],
      summary: 'Daftar ulasan milik pengguna yang sedang login',
      description: 'Wajib login. Diurutkan dari ulasan terbaru, dengan paginasi.',
      security: bearer,
      parameters: [
        param('PageParam'),
        queryParam('limit', 'Jumlah ulasan per halaman (default 20, maksimal 100).', { type: 'integer', minimum: 1, maximum: 100, default: 20 }, 20),
      ],
      responses: {
        200: success('MyReviewListEnvelope', 'Ulasan saya berhasil dimuat'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        500: error('ServerError'),
      },
    },
  },

  '/api/reviews/{id}': {
    put: {
      tags: ['Reviews'],
      summary: 'Perbarui ulasan milik sendiri (atau oleh ADMIN)',
      description: 'Setelah diperbarui, `ratingAvg` dan `ratingCount` kafe dihitung ulang dari tabel reviews.',
      security: bearer,
      parameters: [param('IdParam')],
      requestBody: jsonBody('ReviewRequest', {
        rating: 4,
        comment: 'Ulasan diperbarui.',
      }),
      responses: {
        200: success('ReviewEnvelope', 'Ulasan berhasil diperbarui'),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        500: error('ServerError'),
      },
    },
    delete: {
      tags: ['Reviews'],
      summary: 'Hapus ulasan milik sendiri (atau oleh ADMIN)',
      description: 'Setelah dihapus, `ratingAvg` dan `ratingCount` kafe dihitung ulang dari tabel reviews.',
      security: bearer,
      parameters: [param('IdParam')],
      responses: {
        200: success('MessageEnvelope', 'Ulasan berhasil dihapus'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        500: error('ServerError'),
      },
    },
  },
};
