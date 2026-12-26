'use strict';

const { success, error } = require('../helpers');

module.exports = {
  '/api/health': {
    get: {
      tags: ['Health'],
      summary: 'Periksa kesehatan server dan koneksi database',
      description:
        'Mengembalikan status server sekaligus membuktikan koneksi ke PostgreSQL (`SELECT NOW()`). ' +
        'Endpoint publik tanpa autentikasi.',
      security: [],
      responses: {
        200: success('HealthEnvelope', 'Server hidup dan database terhubung.'),
        500: error('ServerError'),
      },
    },
  },
};
