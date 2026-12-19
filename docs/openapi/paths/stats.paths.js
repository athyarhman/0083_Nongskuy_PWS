'use strict';

const { success, error } = require('../helpers');

const bearer = [{ bearerAuth: [] }];

module.exports = {
  '/api/stats/summary': {
    get: {
      tags: ['Stats (Admin)'],
      summary: 'Ringkasan dasbor admin',
      description:
        'Khusus ADMIN. Berisi jumlah pengguna/kafe/rencana/ulasan, permintaan bergabung yang masih PENDING, ' +
        'sebaran status rencana, lima kafe dengan rating tertinggi, dan lima rencana terbaru.',
      security: bearer,
      responses: {
        200: success('StatsEnvelope', 'Ringkasan dasbor berhasil dimuat'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        500: error('ServerError'),
      },
    },
  },
};
