'use strict';

/**
 * Komponen OpenAPI 3.0 untuk Nongskuy REST API:
 * skema data, parameter, respons, dan skema keamanan Bearer JWT.
 */

function ref(name) {
  return { $ref: `#/components/schemas/${name}` };
}

/** Membungkus skema data ke dalam amplop respons { success, message, data, meta? }. */
function envelope(dataSchema, { meta, message = 'OK' } = {}) {
  const properties = {
    success: { type: 'boolean', example: true },
    message: { type: 'string', example: message },
    data: dataSchema === null ? { nullable: true, example: null } : dataSchema,
  };
  const required = ['success', 'message', 'data'];
  if (meta) {
    properties.meta = meta;
    required.push('meta');
  }
  return { type: 'object', required, properties };
}

function listOf(schemaName) {
  return { type: 'array', items: ref(schemaName) };
}

const paginationMeta = {
  type: 'object',
  properties: {
    page: { type: 'integer', example: 1 },
    limit: { type: 'integer', example: 10 },
    total: { type: 'integer', example: 12 },
    totalPages: { type: 'integer', example: 2 },
    hasNext: { type: 'boolean', example: true },
    hasPrev: { type: 'boolean', example: false },
  },
};

const schemas = {
  // ------------------------------------------------------------------ umum
  PaginationMeta: paginationMeta,

  ErrorResponse: {
    type: 'object',
    required: ['success', 'message'],
    properties: {
      success: { type: 'boolean', example: false },
      message: { type: 'string', example: 'Data yang dikirim belum lengkap atau tidak valid' },
      errors: {
        type: 'array',
        description: 'Rincian kesalahan per field (hanya pada error validasi).',
        items: {
          type: 'object',
          properties: {
            field: { type: 'string', example: 'email' },
            message: { type: 'string', example: 'Format email tidak valid' },
          },
        },
      },
    },
  },

  MessageEnvelope: envelope(null, { message: 'Operasi berhasil' }),

  // ---------------------------------------------------------------- health
  HealthData: {
    type: 'object',
    properties: {
      status: { type: 'string', example: 'up' },
      database: { type: 'string', example: 'connected' },
      time: { type: 'string', format: 'date-time', example: '2026-01-05T08:00:00.000Z' },
    },
  },
  HealthEnvelope: envelope(ref('HealthData'), { message: 'Server sehat' }),

  // ------------------------------------------------------------ pengguna
  User: {
    type: 'object',
    properties: {
      id: { type: 'integer', example: 2 },
      name: { type: 'string', example: 'Gardian Athoya Rahman' },
      email: { type: 'string', format: 'email', example: 'gardian@nongskuy.id' },
      phone: { type: 'string', nullable: true, example: '081200000002' },
      bio: { type: 'string', nullable: true, example: 'Mahasiswa UAD, suka kopi dan ngobrol sampai malam.' },
      avatarUrl: { type: 'string', nullable: true, example: null },
      role: { type: 'string', enum: ['ADMIN', 'USER'], example: 'USER' },
      createdAt: { type: 'string', format: 'date-time', example: '2026-01-05T08:00:00.000Z' },
    },
  },
  AdminUser: {
    allOf: [
      ref('User'),
      {
        type: 'object',
        properties: {
          isActive: { type: 'boolean', example: true },
        },
      },
    ],
  },
  UserEnvelope: envelope(ref('User'), { message: 'Profil berhasil dimuat' }),
  AdminUserEnvelope: envelope(ref('AdminUser'), { message: 'Detail pengguna dimuat' }),
  AdminUserListEnvelope: envelope(listOf('AdminUser'), {
    meta: ref('PaginationMeta'),
    message: 'Daftar pengguna berhasil dimuat',
  }),

  // ----------------------------------------------------------- autentikasi
  Session: {
    type: 'object',
    properties: {
      user: ref('User'),
      tokenType: { type: 'string', example: 'Bearer' },
      accessToken: { type: 'string', description: 'JWT access token (berlaku 15 menit).' },
      refreshToken: { type: 'string', description: 'JWT refresh token (berlaku 7 hari, dirotasi setiap dipakai).' },
      expiresIn: { type: 'integer', description: 'Sisa umur access token dalam detik.', example: 900 },
      refreshExpiresAt: { type: 'string', format: 'date-time', example: '2026-01-12T08:00:00.000Z' },
    },
  },
  SessionEnvelope: envelope(ref('Session'), { message: 'Login berhasil' }),

  RegisterRequest: {
    type: 'object',
    required: ['name', 'email', 'password'],
    properties: {
      name: { type: 'string', minLength: 3, maxLength: 100, example: 'Rani Puspita' },
      email: { type: 'string', format: 'email', example: 'rani@nongskuy.id' },
      password: { type: 'string', minLength: 8, description: 'Minimal 8 karakter, memuat huruf dan angka.', example: 'Rani12345' },
      phone: { type: 'string', maxLength: 25, nullable: true, example: '081234567890' },
      bio: { type: 'string', maxLength: 500, nullable: true, example: 'Suka ngopi sore.' },
    },
  },
  LoginRequest: {
    type: 'object',
    required: ['email', 'password'],
    properties: {
      email: { type: 'string', format: 'email', example: 'gardian@nongskuy.id' },
      password: { type: 'string', example: 'Gardian123' },
    },
  },
  RefreshRequest: {
    type: 'object',
    required: ['refreshToken'],
    properties: {
      refreshToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
    },
  },
  LogoutRequest: {
    type: 'object',
    properties: {
      refreshToken: { type: 'string', description: 'Bila dikirim, refresh token tersebut dicabut.', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
    },
  },
  UpdateProfileRequest: {
    type: 'object',
    properties: {
      name: { type: 'string', minLength: 3, maxLength: 100, example: 'Gardian A. Rahman' },
      phone: { type: 'string', maxLength: 25, example: '081200000002' },
      bio: { type: 'string', maxLength: 500, example: 'Suka kopi dan diskusi project.' },
    },
  },
  ChangePasswordRequest: {
    type: 'object',
    required: ['currentPassword', 'newPassword'],
    properties: {
      currentPassword: { type: 'string', example: 'Gardian123' },
      newPassword: { type: 'string', minLength: 8, description: 'Minimal 8 karakter, memuat huruf dan angka.', example: 'GardianBaru123' },
    },
  },

  CreateUserRequest: {
    type: 'object',
    required: ['name', 'email', 'password'],
    properties: {
      name: { type: 'string', minLength: 3, maxLength: 100, example: 'Pengguna Baru' },
      email: { type: 'string', format: 'email', example: 'baru@nongskuy.id' },
      password: { type: 'string', minLength: 8, description: 'Minimal 8 karakter, memuat huruf dan angka.', example: 'Pengguna123' },
      role: { type: 'string', enum: ['ADMIN', 'USER'], default: 'USER', example: 'USER' },
      phone: { type: 'string', maxLength: 25, nullable: true, example: '081234567890' },
      bio: { type: 'string', maxLength: 500, nullable: true, example: 'Anggota baru Nongskuy.' },
    },
  },
  UpdateUserRequest: {
    type: 'object',
    properties: {
      name: { type: 'string', minLength: 3, maxLength: 100, example: 'Pengguna Diubah' },
      email: { type: 'string', format: 'email', example: 'diubah@nongskuy.id' },
      phone: { type: 'string', maxLength: 25, nullable: true, example: '081234567890' },
      bio: { type: 'string', maxLength: 500, nullable: true, example: 'Bio baru.' },
      role: { type: 'string', enum: ['ADMIN', 'USER'], example: 'ADMIN' },
      isActive: { type: 'boolean', example: true },
      password: { type: 'string', minLength: 8, description: 'Minimal 8 karakter, memuat huruf dan angka.', example: 'PasswordBaru123' },
    },
  },

  // ----------------------------------------------------------------- kafe
  Cafe: {
    type: 'object',
    properties: {
      id: { type: 'integer', example: 3 },
      name: { type: 'string', example: 'Moka Coffee & Eatery' },
      address: { type: 'string', example: 'Jl. Jend. Sudirman No. 42, Cokrodiningratan, Jetis, Yogyakarta' },
      district: { type: 'string', nullable: true, example: 'Kota Yogyakarta' },
      latitude: { type: 'number', example: -7.7874 },
      longitude: { type: 'number', example: 110.3712 },
      priceRange: { type: 'string', enum: ['MURAH', 'SEDANG', 'MAHAL'], example: 'SEDANG' },
      openTime: { type: 'string', nullable: true, example: '08:00' },
      closeTime: { type: 'string', nullable: true, example: '22:00' },
      facilities: { type: 'array', items: { type: 'string' }, example: ['WiFi', 'AC', 'Mushola', 'Parkir'] },
      description: { type: 'string', nullable: true, example: 'Kafe dua lantai dengan area kerja yang nyaman.' },
      photoUrl: { type: 'string', nullable: true, example: 'https://images.unsplash.com/photo-1445116572660-236099ec97a0?w=900&q=80' },
      ratingAvg: { type: 'number', example: 4.5 },
      ratingCount: { type: 'integer', example: 2 },
      distanceKm: { type: 'number', nullable: true, description: 'Jarak dari koordinat pengguna (bila lat & lng dikirim).', example: 0.91 },
      createdBy: { type: 'integer', nullable: true, example: 1 },
      createdAt: { type: 'string', format: 'date-time', example: '2026-01-05T08:00:00.000Z' },
      updatedAt: { type: 'string', format: 'date-time', example: '2026-01-05T08:00:00.000Z' },
    },
  },
  CafeEnvelope: envelope(ref('Cafe'), { message: 'Detail kafe berhasil dimuat' }),
  CafeListEnvelope: envelope(listOf('Cafe'), {
    meta: ref('PaginationMeta'),
    message: 'Daftar kafe berhasil dimuat',
  }),
  NearbyMeta: {
    type: 'object',
    properties: {
      radiusKm: { type: 'number', example: 25 },
      origin: {
        type: 'object',
        properties: {
          lat: { type: 'number', example: -7.7829 },
          lng: { type: 'number', example: 110.3671 },
        },
      },
    },
  },
  NearbyCafeListEnvelope: envelope(listOf('Cafe'), {
    meta: ref('NearbyMeta'),
    message: 'Kafe dalam radius 25 km berhasil dimuat',
  }),
  CafeRequest: {
    type: 'object',
    required: ['name', 'address', 'latitude', 'longitude'],
    properties: {
      name: { type: 'string', minLength: 3, maxLength: 150, example: 'Kafe Baru Yogyakarta' },
      address: { type: 'string', example: 'Jl. Contoh No. 10, Yogyakarta' },
      district: { type: 'string', maxLength: 80, nullable: true, example: 'Kota Yogyakarta' },
      latitude: { type: 'number', minimum: -90, maximum: 90, example: -7.79 },
      longitude: { type: 'number', minimum: -180, maximum: 180, example: 110.36 },
      priceRange: { type: 'string', enum: ['MURAH', 'SEDANG', 'MAHAL'], default: 'MURAH', example: 'SEDANG' },
      openTime: { type: 'string', nullable: true, pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', example: '08:00' },
      closeTime: { type: 'string', nullable: true, pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', example: '22:00' },
      facilities: { type: 'array', items: { type: 'string' }, example: ['WiFi', 'Parkir'] },
      description: { type: 'string', nullable: true, example: 'Kafe nyaman untuk nongkrong.' },
      photoUrl: { type: 'string', nullable: true, example: 'https://example.com/foto-kafe.jpg' },
    },
  },
  CafeUpdateRequest: {
    type: 'object',
    description: 'Hanya field yang dikirim yang akan diubah (minimal satu field).',
    properties: {
      name: { type: 'string', minLength: 3, maxLength: 150, example: 'Kafe Baru (diubah)' },
      address: { type: 'string', example: 'Jl. Contoh No. 11, Yogyakarta' },
      district: { type: 'string', maxLength: 80, nullable: true, example: 'Sleman' },
      latitude: { type: 'number', minimum: -90, maximum: 90, example: -7.78 },
      longitude: { type: 'number', minimum: -180, maximum: 180, example: 110.37 },
      priceRange: { type: 'string', enum: ['MURAH', 'SEDANG', 'MAHAL'], example: 'MAHAL' },
      openTime: { type: 'string', nullable: true, example: '09:00' },
      closeTime: { type: 'string', nullable: true, example: '23:00' },
      facilities: { type: 'array', items: { type: 'string' }, example: ['WiFi'] },
      description: { type: 'string', nullable: true, example: 'Deskripsi baru.' },
      photoUrl: { type: 'string', nullable: true, example: 'https://example.com/foto-baru.jpg' },
    },
  },

  // ------------------------------------------------------ rencana nongkrong
  Plan: {
    type: 'object',
    properties: {
      id: { type: 'integer', example: 1 },
      title: { type: 'string', example: 'Nongkrong santai sambil review UI project' },
      description: { type: 'string', nullable: true, example: 'Butuh teman diskusi sekaligus cari suasana baru.' },
      scheduledAt: { type: 'string', format: 'date-time', example: '2026-01-06T10:00:00.000Z' },
      maxParticipants: { type: 'integer', example: 4 },
      approvedCount: { type: 'integer', example: 2 },
      status: { type: 'string', enum: ['OPEN', 'FULL', 'CANCELLED', 'COMPLETED'], example: 'OPEN' },
      genderPreference: { type: 'string', enum: ['ANY', 'PRIA', 'WANITA'], example: 'ANY' },
      hostId: { type: 'integer', example: 2 },
      hostName: { type: 'string', nullable: true, example: 'Gardian Athoya Rahman' },
      hostAvatarUrl: { type: 'string', nullable: true, example: null },
      hostRating: { type: 'number', nullable: true, example: null },
      cafeId: { type: 'integer', example: 3 },
      cafeName: { type: 'string', nullable: true, example: 'Moka Coffee & Eatery' },
      cafeAddress: { type: 'string', nullable: true, example: 'Jl. Jend. Sudirman No. 42, Jetis, Yogyakarta' },
      cafePhotoUrl: { type: 'string', nullable: true, example: 'https://images.unsplash.com/photo-1445116572660-236099ec97a0?w=900&q=80' },
      cafeLatitude: { type: 'number', nullable: true, example: -7.7874 },
      cafeLongitude: { type: 'number', nullable: true, example: 110.3712 },
      cafeFacilities: { type: 'array', items: { type: 'string' }, example: ['WiFi', 'AC'] },
      distanceKm: { type: 'number', nullable: true, description: 'Jarak kafe rencana dari koordinat pengguna (bila lat & lng dikirim).', example: 0.91 },
      isHost: { type: 'boolean', description: 'true bila pengguna yang meminta adalah pembuat rencana.', example: false },
      myParticipantStatus: { type: 'string', nullable: true, enum: ['PENDING', 'APPROVED', 'REJECTED', 'LEFT', null], example: 'APPROVED' },
      createdAt: { type: 'string', format: 'date-time', example: '2026-01-05T08:00:00.000Z' },
      updatedAt: { type: 'string', format: 'date-time', example: '2026-01-05T08:00:00.000Z' },
    },
  },
  PlanEnvelope: envelope(ref('Plan'), { message: 'Detail rencana berhasil dimuat' }),
  PlanListEnvelope: envelope(listOf('Plan'), {
    meta: ref('PaginationMeta'),
    message: 'Daftar rencana nongkrong berhasil dimuat',
  }),
  PlanStatus: {
    type: 'object',
    properties: {
      id: { type: 'integer', example: 1 },
      status: { type: 'string', enum: ['OPEN', 'FULL', 'CANCELLED', 'COMPLETED'], example: 'COMPLETED' },
    },
  },
  PlanStatusEnvelope: envelope(ref('PlanStatus'), { message: 'Status rencana berhasil diperbarui' }),
  PlanRequest: {
    type: 'object',
    required: ['title', 'cafeId', 'scheduledAt', 'maxParticipants'],
    properties: {
      title: { type: 'string', minLength: 5, maxLength: 150, example: 'Nongkrong sore di Moka Coffee' },
      description: { type: 'string', nullable: true, example: 'Ngobrol santai sambil ngopi.' },
      cafeId: { type: 'integer', example: 3 },
      scheduledAt: { type: 'string', format: 'date-time', description: 'Tidak boleh lebih awal dari 60 detik yang lalu.', example: '2026-02-01T10:00:00.000Z' },
      maxParticipants: { type: 'integer', minimum: 2, maximum: 20, example: 4 },
      genderPreference: { type: 'string', enum: ['ANY', 'PRIA', 'WANITA'], default: 'ANY', example: 'ANY' },
    },
  },
  PlanUpdateRequest: {
    type: 'object',
    description: 'Hanya field yang dikirim yang diubah (minimal satu field).',
    properties: {
      title: { type: 'string', minLength: 5, maxLength: 150, example: 'Nongkrong sore di Moka Coffee (diubah)' },
      description: { type: 'string', nullable: true, example: 'Deskripsi baru.' },
      cafeId: { type: 'integer', example: 4 },
      scheduledAt: { type: 'string', format: 'date-time', example: '2026-02-02T10:00:00.000Z' },
      maxParticipants: { type: 'integer', minimum: 2, maximum: 20, example: 6 },
      genderPreference: { type: 'string', enum: ['ANY', 'PRIA', 'WANITA'], example: 'WANITA' },
      status: { type: 'string', enum: ['OPEN', 'FULL', 'CANCELLED', 'COMPLETED'], example: 'OPEN' },
    },
  },
  PlanStatusRequest: {
    type: 'object',
    required: ['status'],
    properties: {
      status: { type: 'string', enum: ['OPEN', 'FULL', 'CANCELLED', 'COMPLETED'], example: 'COMPLETED' },
    },
  },

  // -------------------------------------------------------------- peserta
  Participant: {
    type: 'object',
    properties: {
      id: { type: 'integer', example: 1 },
      planId: { type: 'integer', example: 1 },
      planTitle: { type: 'string', nullable: true, example: 'Nongkrong santai sambil review UI project' },
      planScheduledAt: { type: 'string', format: 'date-time', nullable: true, example: '2026-01-06T10:00:00.000Z' },
      cafeName: { type: 'string', nullable: true, example: 'Moka Coffee & Eatery' },
      userId: { type: 'integer', example: 3 },
      userName: { type: 'string', nullable: true, example: 'Sinta Maharani' },
      userEmail: { type: 'string', nullable: true, example: 'sinta@nongskuy.id' },
      userAvatarUrl: { type: 'string', nullable: true, example: null },
      userBio: { type: 'string', nullable: true, example: 'Sering nongkrong sambil mengerjakan skripsi.' },
      status: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED', 'LEFT'], example: 'PENDING' },
      note: { type: 'string', nullable: true, example: 'Boleh ikut, saya juga sedang belajar Compose.' },
      joinedAt: { type: 'string', format: 'date-time', example: '2026-01-05T08:00:00.000Z' },
    },
  },
  ParticipantEnvelope: envelope(ref('Participant'), { message: 'Permintaan bergabung berhasil dikirim' }),
  ParticipantMeta: {
    type: 'object',
    properties: {
      canManage: { type: 'boolean', description: 'true bila pengguna adalah host rencana atau ADMIN.', example: true },
    },
  },
  ParticipantListEnvelope: envelope(listOf('Participant'), {
    meta: ref('ParticipantMeta'),
    message: 'Daftar peserta berhasil dimuat',
  }),
  JoinPlanRequest: {
    type: 'object',
    properties: {
      note: { type: 'string', maxLength: 255, nullable: true, example: 'Ikut dong, saya bawa laptop juga.' },
    },
  },
  ParticipantStatusRequest: {
    type: 'object',
    required: ['status'],
    properties: {
      status: { type: 'string', enum: ['APPROVED', 'REJECTED'], example: 'APPROVED' },
    },
  },

  // --------------------------------------------------------------- ulasan
  Review: {
    type: 'object',
    properties: {
      id: { type: 'integer', example: 1 },
      cafeId: { type: 'integer', example: 1 },
      cafeName: { type: 'string', nullable: true, example: 'Kopi Klotok' },
      planId: { type: 'integer', nullable: true, example: null },
      userId: { type: 'integer', example: 2 },
      userName: { type: 'string', nullable: true, example: 'Gardian Athoya Rahman' },
      userAvatarUrl: { type: 'string', nullable: true, example: null },
      rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
      comment: { type: 'string', nullable: true, example: 'Suasana sawahnya luar biasa, kopinya mantap.' },
      createdAt: { type: 'string', format: 'date-time', example: '2026-01-05T08:00:00.000Z' },
      updatedAt: { type: 'string', format: 'date-time', example: '2026-01-05T08:00:00.000Z' },
    },
  },
  ReviewEnvelope: envelope(ref('Review'), { message: 'Ulasan berhasil dikirim' }),
  ReviewListMeta: {
    allOf: [
      ref('PaginationMeta'),
      {
        type: 'object',
        properties: {
          averageRating: { type: 'number', description: 'Rata-rata rating sesuai hasil pencarian/filter.', example: 4.5 },
        },
      },
    ],
  },
  ReviewListEnvelope: envelope(listOf('Review'), {
    meta: ref('ReviewListMeta'),
    message: 'Daftar ulasan berhasil dimuat',
  }),
  MyReviewListEnvelope: envelope(listOf('Review'), {
    meta: ref('PaginationMeta'),
    message: 'Ulasan saya berhasil dimuat',
  }),
  ReviewRequest: {
    type: 'object',
    required: ['rating'],
    properties: {
      rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
      comment: { type: 'string', maxLength: 500, nullable: true, example: 'Tempatnya nyaman dan kopinya enak.' },
      planId: { type: 'integer', nullable: true, description: 'Opsional, rencana nongkrong terkait ulasan.', example: null },
    },
  },

  // ------------------------------------------------------------ statistik
  StatsSummary: {
    type: 'object',
    properties: {
      total_users: { type: 'integer', example: 6 },
      total_cafes: { type: 'integer', example: 12 },
      total_plans: { type: 'integer', example: 10 },
      total_reviews: { type: 'integer', example: 20 },
      pending_requests: { type: 'integer', example: 2 },
    },
  },
  StatsStatusItem: {
    type: 'object',
    properties: {
      status: { type: 'string', example: 'OPEN' },
      total: { type: 'integer', example: 8 },
    },
  },
  StatsTopCafe: {
    type: 'object',
    properties: {
      id: { type: 'integer', example: 10 },
      name: { type: 'string', example: 'Ruang Seduh Kopi' },
      district: { type: 'string', nullable: true, example: 'Sleman' },
      ratingAvg: { type: 'number', example: 4.5 },
      ratingCount: { type: 'integer', example: 2 },
      planCount: { type: 'integer', example: 1 },
    },
  },
  StatsRecentPlan: {
    type: 'object',
    properties: {
      id: { type: 'integer', example: 1 },
      title: { type: 'string', example: 'Nongkrong santai sambil review UI project' },
      scheduledAt: { type: 'string', format: 'date-time', example: '2026-01-06T10:00:00.000Z' },
      status: { type: 'string', example: 'OPEN' },
      cafeName: { type: 'string', nullable: true, example: 'Moka Coffee & Eatery' },
      hostName: { type: 'string', nullable: true, example: 'Gardian Athoya Rahman' },
    },
  },
  DashboardStats: {
    type: 'object',
    properties: {
      summary: ref('StatsSummary'),
      plansByStatus: { type: 'array', items: ref('StatsStatusItem') },
      topCafes: { type: 'array', items: ref('StatsTopCafe') },
      recentPlans: { type: 'array', items: ref('StatsRecentPlan') },
    },
  },
  StatsEnvelope: envelope(ref('DashboardStats'), { message: 'Ringkasan dasbor berhasil dimuat' }),
};

// Parameter yang dipakai berulang di banyak endpoint.
const parameters = {
  PageParam: {
    name: 'page',
    in: 'query',
    required: false,
    description: 'Nomor halaman (default 1, maksimal 10000).',
    schema: { type: 'integer', minimum: 1, default: 1 },
  },
  LimitParam: {
    name: 'limit',
    in: 'query',
    required: false,
    description: 'Jumlah data per halaman (default 10, maksimal 100).',
    schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 },
  },
  IdParam: {
    name: 'id',
    in: 'path',
    required: true,
    description: 'ID data (bilangan bulat positif).',
    schema: { type: 'integer', minimum: 1 },
  },
  ParticipantIdParam: {
    name: 'participantId',
    in: 'path',
    required: true,
    description: 'ID peserta pada rencana.',
    schema: { type: 'integer', minimum: 1 },
  },
};

const responses = {
  BadRequest: {
    description: 'Permintaan tidak valid (parameter/body salah).',
    content: { 'application/json': { schema: ref('ErrorResponse') } },
  },
  ValidationError: {
    description: 'Validasi input gagal; `errors` memuat rincian per field.',
    content: {
      'application/json': {
        schema: ref('ErrorResponse'),
        example: {
          success: false,
          message: 'Data yang dikirim belum lengkap atau tidak valid',
          errors: [
            { field: 'name', message: 'Nama minimal 3 karakter' },
            { field: 'email', message: 'Format email tidak valid' },
          ],
        },
      },
    },
  },
  Unauthorized: {
    description: 'Token tidak ada, tidak valid, atau sudah kedaluwarsa.',
    content: {
      'application/json': {
        schema: ref('ErrorResponse'),
        example: { success: false, message: 'Header Authorization tidak ditemukan' },
      },
    },
  },
  Forbidden: {
    description: 'Pengguna tidak memiliki peran/hak akses untuk aksi ini.',
    content: {
      'application/json': {
        schema: ref('ErrorResponse'),
        example: { success: false, message: 'Akses ditolak. Fitur ini hanya untuk peran: ADMIN' },
      },
    },
  },
  NotFound: {
    description: 'Data yang diminta tidak ditemukan.',
    content: {
      'application/json': {
        schema: ref('ErrorResponse'),
        example: { success: false, message: 'Data tidak ditemukan' },
      },
    },
  },
  Conflict: {
    description: 'Konflik data (duplikat, kuota penuh, atau relasi masih terpakai).',
    content: {
      'application/json': {
        schema: ref('ErrorResponse'),
        example: { success: false, message: 'Data sudah ada. Gunakan nilai lain.' },
      },
    },
  },
  PayloadTooLarge: {
    description: 'Ukuran body request melebihi batas 2 MB.',
    content: { 'application/json': { schema: ref('ErrorResponse') } },
  },
  ServerError: {
    description: 'Kesalahan tak terduga pada server.',
    content: {
      'application/json': {
        schema: ref('ErrorResponse'),
        example: { success: false, message: 'Terjadi kesalahan pada server' },
      },
    },
  },
};

const securitySchemes = {
  bearerAuth: {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
    description:
      'Masukkan access token JWT pada header `Authorization: Bearer <accessToken>`. ' +
      'Dapatkan dari `POST /api/auth/login` atau `POST /api/auth/register` (berlaku 15 menit, perbarui lewat `POST /api/auth/refresh`).',
  },
};

module.exports = { schemas, parameters, responses, securitySchemes };
