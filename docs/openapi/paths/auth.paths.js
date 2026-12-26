'use strict';

const { success, error, jsonBody, optionalJsonBody } = require('../helpers');

const bearer = [{ bearerAuth: [] }];

module.exports = {
  '/api/auth/register': {
    post: {
      tags: ['Auth'],
      summary: 'Registrasi pengguna baru (peran USER)',
      description:
        'Membuat akun baru dengan peran USER lalu langsung menerbitkan pasangan access token (15 menit) ' +
        'dan refresh token (7 hari, hash SHA-256 disimpan di tabel refresh_tokens).',
      security: [],
      requestBody: jsonBody('RegisterRequest', {
        name: 'Rani Puspita',
        email: 'rani@nongskuy.id',
        password: 'Rani12345',
        phone: '081234567890',
        bio: 'Suka ngopi sore.',
      }),
      responses: {
        201: success('SessionEnvelope', 'Registrasi berhasil. Selamat bergabung di Nongskuy!'),
        400: error('ValidationError'),
        409: error('Conflict'),
        500: error('ServerError'),
      },
    },
  },

  '/api/auth/login': {
    post: {
      tags: ['Auth'],
      summary: 'Login dan dapatkan access token + refresh token',
      description:
        'Memeriksa email & password (bcrypt). Akun dengan `isActive = false` ditolak dengan 403. ' +
        'Setiap login membuat sesi baru (baris refresh_tokens baru).',
      security: [],
      requestBody: jsonBody('LoginRequest', {
        email: 'gardian@nongskuy.id',
        password: 'Gardian123',
      }),
      responses: {
        200: success('SessionEnvelope', 'Login berhasil'),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        500: error('ServerError'),
      },
    },
  },

  '/api/auth/refresh': {
    post: {
      tags: ['Auth'],
      summary: 'Perbarui access token dengan rotasi refresh token',
      description:
        'Refresh token lama dicabut lalu sesi baru diterbitkan. Memakai ulang token yang sudah dicabut ' +
        'atau token bertanda tangan valid yang tidak dikenali akan mencabut seluruh sesi pengguna tersebut.',
      security: [],
      requestBody: jsonBody('RefreshRequest', {
        refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      }),
      responses: {
        200: success('SessionEnvelope', 'Token berhasil diperbarui'),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        500: error('ServerError'),
      },
    },
  },

  '/api/auth/logout': {
    post: {
      tags: ['Auth'],
      summary: 'Logout dan cabut refresh token',
      description: 'Mencabut refresh token yang dikirim pada body. Bila body kosong, tetap membalas sukses.',
      security: [],
      requestBody: optionalJsonBody('LogoutRequest', {
        refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      }),
      responses: {
        200: success('MessageEnvelope', 'Logout berhasil'),
        500: error('ServerError'),
      },
    },
  },

  '/api/auth/me': {
    get: {
      tags: ['Auth'],
      summary: 'Ambil profil pengguna yang sedang login',
      security: bearer,
      responses: {
        200: success('UserEnvelope', 'Profil berhasil dimuat'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        500: error('ServerError'),
      },
    },
    patch: {
      tags: ['Auth'],
      summary: 'Perbarui profil sendiri (nama, telepon, bio)',
      security: bearer,
      requestBody: jsonBody('UpdateProfileRequest', {
        name: 'Gardian A. Rahman',
        phone: '081200000002',
        bio: 'Suka kopi dan diskusi project.',
      }),
      responses: {
        200: success('UserEnvelope', 'Profil berhasil diperbarui'),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        500: error('ServerError'),
      },
    },
  },

  '/api/auth/me/avatar': {
    post: {
      tags: ['Auth'],
      summary: 'Unggah foto profil (multipart/form-data, field: avatar)',
      description:
        'Menerima file JPG, PNG, atau WEBP dengan ukuran maksimal 5 MB. Nama berkas diacak oleh server. ' +
        'Driver `local` menyimpan ke folder `uploads/` (URL `/uploads/<nama>`); driver `supabase` mengunggah ke Supabase Storage.',
      security: bearer,
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              required: ['avatar'],
              properties: {
                avatar: { type: 'string', format: 'binary', description: 'Berkas gambar JPG/PNG/WEBP maksimal 5 MB.' },
              },
            },
          },
        },
      },
      responses: {
        200: success('UserEnvelope', 'Foto profil berhasil diperbarui'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        500: error('ServerError'),
      },
    },
  },

  '/api/auth/change-password': {
    post: {
      tags: ['Auth'],
      summary: 'Ganti password lalu cabut seluruh sesi',
      description:
        'Memverifikasi `currentPassword`, menyimpan hash password baru (bcrypt 10 putaran), ' +
        'dan mencabut semua refresh token pengguna sehingga harus login ulang.',
      security: bearer,
      requestBody: jsonBody('ChangePasswordRequest', {
        currentPassword: 'Gardian123',
        newPassword: 'GardianBaru123',
      }),
      responses: {
        200: success('MessageEnvelope', 'Password berhasil diubah. Silakan login kembali.'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        500: error('ServerError'),
      },
    },
  },
};
