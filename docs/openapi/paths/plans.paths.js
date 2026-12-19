'use strict';

const { success, error, jsonBody, param, queryParam } = require('../helpers');

const bearer = [{ bearerAuth: [] }];
const optionalBearer = [{}, { bearerAuth: [] }];

function planQueryParams() {
  return [
    param('PageParam'),
    param('LimitParam'),
    queryParam('q', 'Cari pada judul, deskripsi, atau nama kafe.', { type: 'string' }, 'nongkrong'),
    queryParam('status', 'Filter status rencana. Nilai di luar daftar menghasilkan 400.', {
      type: 'string',
      enum: ['OPEN', 'FULL', 'CANCELLED', 'COMPLETED'],
    }, 'OPEN'),
    queryParam('cafeId', 'Filter rencana pada kafe tertentu.', { type: 'integer' }, 3),
    queryParam('hostId', 'Filter rencana milik host tertentu.', { type: 'integer' }, 2),
    queryParam('mine', 'Bila `true`, hanya rencana yang dibuat pengguna yang login.', { type: 'boolean' }, true),
    queryParam('joined', 'Bila `true`, hanya rencana yang sedang/pernah diajukan pengguna yang login (PENDING/APPROVED).', { type: 'boolean' }, true),
    queryParam('upcoming', 'Bila `true`, hanya rencana dengan `scheduledAt` >= sekarang.', { type: 'boolean' }, true),
    queryParam('sort', 'Urutan hasil: `distance` membutuhkan `lat` & `lng` (tanpa itu jatuh ke `soonest`).', {
      type: 'string',
      enum: ['soonest', 'newest', 'distance', 'popular'],
      default: 'soonest',
    }, 'popular'),
    queryParam('lat', 'Lintang pengguna (-90..90) untuk `distanceKm` dan sort `distance`.', { type: 'number', minimum: -90, maximum: 90 }, -7.7829),
    queryParam('lng', 'Bujur pengguna (-180..180) untuk `distanceKm` dan sort `distance`.', { type: 'number', minimum: -180, maximum: 180 }, 110.3671),
  ];
}

module.exports = {
  '/api/plans': {
    get: {
      tags: ['Plans'],
      summary: 'Daftar rencana nongkrong (pencarian, filter, urutan, paginasi)',
      description:
        'Token opsional. Bila login, setiap rencana menyertakan `isHost` dan `myParticipantStatus` milik pengguna. ' +
        '`approvedCount` dihitung dari peserta berstatus APPROVED.',
      security: optionalBearer,
      parameters: planQueryParams(),
      responses: {
        200: success('PlanListEnvelope', 'Daftar rencana nongkrong berhasil dimuat'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        500: error('ServerError'),
      },
    },
    post: {
      tags: ['Plans'],
      summary: 'Buat rencana nongkrong baru',
      description:
        'Wajib login. Status awal selalu `OPEN` dan pembuat menjadi host (`isHost: true`). ' +
        '`scheduledAt` tidak boleh lebih awal dari 60 detik yang lalu.',
      security: bearer,
      requestBody: jsonBody('PlanRequest', {
        title: 'Nongkrong sore di Moka Coffee',
        description: 'Ngobrol santai sambil ngopi.',
        cafeId: 3,
        scheduledAt: '2026-02-01T10:00:00.000Z',
        maxParticipants: 4,
        genderPreference: 'ANY',
      }),
      responses: {
        201: success('PlanEnvelope', 'Rencana nongkrong berhasil dibuat'),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        500: error('ServerError'),
      },
    },
  },

  '/api/plans/{id}': {
    get: {
      tags: ['Plans'],
      summary: 'Detail satu rencana nongkrong',
      description:
        'Token opsional. Sertakan `lat` & `lng` untuk mendapatkan `distanceKm` kafe rencana. ' +
        'Status keikutsertaan (`myParticipantStatus`) dan `isHost` dihitung untuk pengguna yang login.',
      security: optionalBearer,
      parameters: [
        param('IdParam'),
        queryParam('lat', 'Lintang pengguna (-90..90), opsional.', { type: 'number', minimum: -90, maximum: 90 }, -7.7829),
        queryParam('lng', 'Bujur pengguna (-180..180), opsional.', { type: 'number', minimum: -180, maximum: 180 }, 110.3671),
      ],
      responses: {
        200: success('PlanEnvelope', 'Detail rencana berhasil dimuat'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        404: error('NotFound'),
        500: error('ServerError'),
      },
    },
    put: {
      tags: ['Plans'],
      summary: 'Perbarui rencana nongkrong (host atau ADMIN)',
      description:
        'Update parsial. Hanya host pembuat rencana atau ADMIN yang boleh mengubah (selain itu 403). ' +
        'Aturan jadwal masa lalu hanya berlaku saat membuat rencana baru.',
      security: bearer,
      parameters: [param('IdParam')],
      requestBody: jsonBody('PlanUpdateRequest', {
        title: 'Nongkrong sore di Moka Coffee (diubah)',
        maxParticipants: 6,
      }),
      responses: {
        200: success('PlanEnvelope', 'Rencana nongkrong berhasil diperbarui'),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        500: error('ServerError'),
      },
    },
    delete: {
      tags: ['Plans'],
      summary: 'Hapus rencana nongkrong (host atau ADMIN)',
      security: bearer,
      parameters: [param('IdParam')],
      responses: {
        200: success('MessageEnvelope', 'Rencana nongkrong berhasil dihapus'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        500: error('ServerError'),
      },
    },
  },

  '/api/plans/{id}/status': {
    patch: {
      tags: ['Plans'],
      summary: 'Ubah status rencana (host atau ADMIN)',
      description: 'Mengubah status rencana menjadi OPEN, FULL, CANCELLED, atau COMPLETED.',
      security: bearer,
      parameters: [param('IdParam')],
      requestBody: jsonBody('PlanStatusRequest', { status: 'COMPLETED' }),
      responses: {
        200: success('PlanStatusEnvelope', 'Status rencana berhasil diperbarui'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        500: error('ServerError'),
      },
    },
  },

  '/api/plans/{id}/participants': {
    get: {
      tags: ['Participants'],
      summary: 'Daftar peserta rencana nongkrong',
      description:
        'Wajib login. Host rencana dan ADMIN melihat semua pengaju (PENDING lebih dulu, lalu APPROVED/REJECTED) ' +
        'dengan `meta.canManage: true`. Pengguna lain hanya melihat peserta berstatus APPROVED.',
      security: bearer,
      parameters: [param('IdParam')],
      responses: {
        200: success('ParticipantListEnvelope', 'Daftar peserta berhasil dimuat'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        500: error('ServerError'),
      },
    },
    post: {
      tags: ['Participants'],
      summary: 'Ajukan diri bergabung ke rencana nongkrong',
      description:
        'Status awal PENDING. Memakai transaksi dengan `SELECT ... FOR UPDATE` pada baris rencana agar kuota tidak terlampaui ' +
        'saat banyak permintaan bersamaan. Host tidak dapat bergabung ke rencananya sendiri (400). ' +
        'Rencana yang tidak berstatus OPEN tidak dapat diikuti (400). Pengajuan ganda saat masih PENDING/APPROVED ditolak 409. ' +
        'Pengguna yang sebelumnya REJECTED/LEFT dapat mengajukan ulang (baris dihidupkan kembali menjadi PENDING).',
      security: bearer,
      parameters: [param('IdParam')],
      requestBody: {
        required: false,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/JoinPlanRequest' },
            example: { note: 'Ikut dong, saya bawa laptop juga.' },
          },
        },
      },
      responses: {
        201: success('ParticipantEnvelope', 'Permintaan bergabung berhasil dikirim'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        409: error('Conflict'),
        500: error('ServerError'),
      },
    },
  },

  '/api/plans/{id}/participants/{participantId}': {
    patch: {
      tags: ['Participants'],
      summary: 'Setujui atau tolak permintaan bergabung (host atau ADMIN)',
      description:
        'Berjalan dalam transaksi dengan row lock pada rencana. Menyetujui saat kuota penuh ditolak 409. ' +
        'Status rencana disinkronkan otomatis: OPEN → FULL saat jumlah APPROVED mencapai `maxParticipants`, ' +
        'dan FULL → OPEN saat turun di bawahnya (status CANCELLED/COMPLETED tidak diubah).',
      security: bearer,
      parameters: [param('IdParam'), param('ParticipantIdParam')],
      requestBody: jsonBody('ParticipantStatusRequest', { status: 'APPROVED' }),
      responses: {
        200: success('ParticipantEnvelope', 'Peserta berhasil disetujui / Permintaan peserta ditolak'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        409: error('Conflict'),
        500: error('ServerError'),
      },
    },
    delete: {
      tags: ['Participants'],
      summary: 'Keluarkan peserta atau keluar sendiri dari rencana',
      description:
        'Peserta boleh keluar sendiri; host atau ADMIN boleh mengeluarkan peserta mana pun (selain itu 403). ' +
        'Bila rencana berstatus FULL dan jumlah APPROVED turun di bawah kuota, status kembali OPEN.',
      security: bearer,
      parameters: [param('IdParam'), param('ParticipantIdParam')],
      responses: {
        200: success('MessageEnvelope', 'Peserta berhasil dikeluarkan dari rencana'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        500: error('ServerError'),
      },
    },
  },
};
