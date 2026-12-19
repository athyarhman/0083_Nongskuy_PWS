'use strict';

const { success, error, jsonBody, param, queryParam } = require('../helpers');

const bearer = [{ bearerAuth: [] }];

module.exports = {
  '/api/users': {
    get: {
      tags: ['Users (Admin)'],
      summary: 'Daftar pengguna (pencarian, filter peran, paginasi)',
      description:
        'Khusus ADMIN. Mencari berdasarkan nama atau email (`q`), memfilter `role`, dan mengurutkan dari yang terbaru. ' +
        'Setiap data menyertakan `isActive`.',
      security: bearer,
      parameters: [
        param('PageParam'),
        param('LimitParam'),
        queryParam('q', 'Cari pada nama atau email.', { type: 'string' }, 'gardian'),
        queryParam('role', 'Filter peran.', { type: 'string', enum: ['ADMIN', 'USER'] }, 'USER'),
      ],
      responses: {
        200: success('AdminUserListEnvelope', 'Daftar pengguna berhasil dimuat'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        500: error('ServerError'),
      },
    },
    post: {
      tags: ['Users (Admin)'],
      summary: 'Buat akun pengguna baru (boleh ADMIN atau USER)',
      description: 'Khusus ADMIN. Password wajib minimal 8 karakter serta memuat huruf dan angka.',
      security: bearer,
      requestBody: jsonBody('CreateUserRequest', {
        name: 'Pengguna Baru',
        email: 'baru@nongskuy.id',
        password: 'Pengguna123',
        role: 'USER',
        phone: '081234567890',
      }),
      responses: {
        201: success('AdminUserEnvelope', 'Akun pengguna berhasil dibuat'),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        409: error('Conflict'),
        500: error('ServerError'),
      },
    },
  },

  '/api/users/{id}': {
    get: {
      tags: ['Users (Admin)'],
      summary: 'Detail satu pengguna',
      security: bearer,
      parameters: [param('IdParam')],
      responses: {
        200: success('AdminUserEnvelope', 'Detail pengguna dimuat'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        500: error('ServerError'),
      },
    },
    put: {
      tags: ['Users (Admin)'],
      summary: 'Perbarui data pengguna',
      description:
        'Khusus ADMIN. Hanya field yang dikirim yang diubah. Bila `isActive` diubah menjadi `false`, ' +
        'seluruh refresh token pengguna tersebut langsung dicabut.',
      security: bearer,
      parameters: [param('IdParam')],
      requestBody: jsonBody('UpdateUserRequest', {
        name: 'Pengguna Diubah',
        role: 'ADMIN',
        isActive: true,
      }),
      responses: {
        200: success('AdminUserEnvelope', 'Data pengguna berhasil diperbarui'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        409: error('Conflict'),
        500: error('ServerError'),
      },
    },
    delete: {
      tags: ['Users (Admin)'],
      summary: 'Hapus akun pengguna',
      description: 'Khusus ADMIN. ADMIN tidak dapat menghapus akunnya sendiri (400).',
      security: bearer,
      parameters: [param('IdParam')],
      responses: {
        200: success('MessageEnvelope', 'Akun pengguna berhasil dihapus'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        500: error('ServerError'),
      },
    },
  },
};
