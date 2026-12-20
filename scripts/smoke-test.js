'use strict';

/**
 * Smoke test REST API Nongskuy (40 pemeriksaan).
 *
 * Skrip ini memanggil seluruh endpoint utama secara berurutan (CRUD lengkap
 * untuk kafe, rencana nongkrong, peserta, ulasan, pengguna, statistik) lalu
 * mencetak ringkasan lulus/gagal. Berguna untuk memastikan backend siap
 * sebelum demo dan presentasi.
 *
 * Prasyarat : database sudah di-seed (npm run db:reset) dan server sudah hidup (npm start).
 * Jalankan  : npm run smoke-test
 * Opsi      : SMOKE_BASE_URL=http://127.0.0.1:3000/api npm run smoke-test
 */

require('dotenv').config();

const BASE_URL = process.env.SMOKE_BASE_URL || `http://127.0.0.1:${process.env.PORT || 3000}/api`;

let passed = 0;
let failed = 0;
const failures = [];

function log(message) {
  console.log(message);
}

async function request(method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let json = null;
  try {
    json = await response.json();
  } catch (error) {
    json = null;
  }
  return { status: response.status, json };
}

function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
    log(`  PASS  ${name}`);
  } else {
    failed += 1;
    failures.push(`${name} ${detail}`);
    log(`  FAIL  ${name} ${detail}`);
  }
}

async function main() {
  log(`Smoke test terhadap ${BASE_URL}\n`);

  // ---------------------------------------------------------------- health
  log('[1] Kesehatan server');
  const health = await request('GET', '/health');
  check('GET /health', health.status === 200 && health.json?.data?.database === 'connected');

  // ---------------------------------------------------------------- login
  log('\n[2] Autentikasi (login, JWT, refresh token)');
  const login = await request('POST', '/auth/login', {
    body: { email: 'gardian@nongskuy.id', password: 'Gardian123' },
  });
  check('POST /auth/login', login.status === 200 && !!login.json?.data?.accessToken);
  const userRefresh = login.json?.data?.refreshToken;
  check('access token berumur pendek (<= 900 detik)', login.json?.data?.expiresIn <= 900);

  const adminLogin = await request('POST', '/auth/login', {
    body: { email: 'admin@nongskuy.id', password: 'Admin123' },
  });
  check('login admin', adminLogin.status === 200 && adminLogin.json?.data?.user?.role === 'ADMIN');
  const adminToken = adminLogin.json?.data?.accessToken;

  const refresh = await request('POST', '/auth/refresh', { body: { refreshToken: userRefresh } });
  check('POST /auth/refresh (rotasi token)', refresh.status === 200 && !!refresh.json?.data?.accessToken);
  check(
    'refresh token lama tidak bisa dipakai ulang',
    (await request('POST', '/auth/refresh', { body: { refreshToken: userRefresh } })).status === 401,
  );
  const refreshedToken = refresh.json?.data?.accessToken;

  const me = await request('GET', '/auth/me', { token: refreshedToken });
  check('GET /auth/me', me.status === 200 && me.json?.data?.email === 'gardian@nongskuy.id');

  const unauthorized = await request('GET', '/auth/me');
  check('endpoint terproteksi menolak tanpa token (401)', unauthorized.status === 401);

  const forbidden = await request('GET', '/users', { token: refreshedToken });
  check('otorisasi peran: USER ditolak dari /users (403)', forbidden.status === 403);

  // ---------------------------------------------------------------- kafe
  log('\n[3] Kafe (CRUDS + Location Based Service)');
  const nearby = await request('GET', '/cafes/nearby?lat=-7.7829&lng=110.3671&radiusKm=30&limit=5');
  check('GET /cafes/nearby', nearby.status === 200 && nearby.json.data.length > 0);
  check(
    'jarak kafe terdekat terurut naik',
    nearby.json.data.every((cafe, index, list) => index === 0 || list[index - 1].distanceKm <= cafe.distanceKm),
  );

  const search = await request('GET', '/cafes?q=kopi&sort=rating&limit=20');
  check('GET /cafes?q=kopi (search)', search.status === 200 && search.json.data.length > 0);

  const createCafe = await request('POST', '/cafes', {
    token: adminToken,
    body: {
      name: 'Kafe Uji Smoke Test',
      address: 'Jl. Uji Coba No. 1, Yogyakarta',
      latitude: -7.79,
      longitude: 110.36,
      district: 'Kota Yogyakarta',
      priceRange: 'MURAH',
      openTime: '08:00',
      closeTime: '22:00',
      facilities: ['WiFi', 'Parkir'],
      description: 'Kafe untuk pengujian otomatis.',
    },
  });
  check('POST /cafes (admin)', createCafe.status === 201);
  const newCafeId = createCafe.json?.data?.id;

  const updateCafe = await request('PUT', `/cafes/${newCafeId}`, {
    token: adminToken,
    body: { name: 'Kafe Uji Smoke Test (diubah)', priceRange: 'SEDANG' },
  });
  check('PUT /cafes/:id', updateCafe.status === 200 && updateCafe.json.data.priceRange === 'SEDANG');

  // ---------------------------------------------------------------- rencana
  log('\n[4] Rencana nongkrong (CRUDS)');
  const plans = await request('GET', '/plans?upcoming=true&sort=soonest&limit=10', {
    token: refreshedToken,
  });
  check('GET /plans', plans.status === 200 && plans.json.data.length > 0);
  check('meta paginasi tersedia', typeof plans.json?.meta?.total === 'number');

  const scheduledAt = new Date(Date.now() + 36 * 60 * 60 * 1000).toISOString();
  const createPlan = await request('POST', '/plans', {
    token: refreshedToken,
    body: {
      title: 'Rencana uji smoke test otomatis',
      description: 'Dibuat oleh skrip pengujian.',
      cafeId: newCafeId,
      scheduledAt,
      maxParticipants: 3,
      genderPreference: 'ANY',
    },
  });
  check('POST /plans', createPlan.status === 201);
  const newPlanId = createPlan.json?.data?.id;
  check('pembuat ditandai sebagai host', createPlan.json?.data?.isHost === true);

  const updatePlan = await request('PUT', `/plans/${newPlanId}`, {
    token: refreshedToken,
    body: { title: 'Rencana uji smoke test (diubah)', maxParticipants: 5 },
  });
  check('PUT /plans/:id', updatePlan.status === 200 && updatePlan.json.data.maxParticipants === 5);

  // ---------------------------------------------------------------- peserta
  log('\n[5] Peserta (join, approve, remove)');
  const sintaLogin = await request('POST', '/auth/login', {
    body: { email: 'sinta@nongskuy.id', password: 'Sinta123' },
  });
  const sintaToken = sintaLogin.json?.data?.accessToken;

  const join = await request('POST', `/plans/${newPlanId}/participants`, {
    token: sintaToken,
    body: { note: 'Ikut pengujian otomatis.' },
  });
  check('POST /plans/:id/participants (ajukan bergabung)', join.status === 201);
  const participantId = join.json?.data?.id;
  check('status awal peserta PENDING', join.json?.data?.status === 'PENDING');

  const duplicateJoin = await request('POST', `/plans/${newPlanId}/participants`, {
    token: sintaToken,
    body: {},
  });
  check('tidak bisa mengajukan dua kali (409)', duplicateJoin.status === 409);

  const hostJoin = await request('POST', `/plans/${newPlanId}/participants`, {
    token: refreshedToken,
    body: {},
  });
  check('host tidak bisa bergabung ke rencananya sendiri (400)', hostJoin.status === 400);

  const approve = await request('PATCH', `/plans/${newPlanId}/participants/${participantId}`, {
    token: refreshedToken,
    body: { status: 'APPROVED' },
  });
  check('PATCH peserta (setujui)', approve.status === 200 && approve.json.data.status === 'APPROVED');

  const participants = await request('GET', `/plans/${newPlanId}/participants`, {
    token: refreshedToken,
  });
  check(
    'GET /plans/:id/participants',
    participants.status === 200 && participants.json.data.length === 1,
  );

  // ---------------------------------------------------------------- ulasan
  log('\n[6] Ulasan (CRUD)');
  const review = await request('POST', `/cafes/${newCafeId}/reviews`, {
    token: refreshedToken,
    body: { rating: 5, comment: 'Ulasan otomatis dari smoke test.' },
  });
  check('POST /cafes/:id/reviews', review.status === 201);
  const reviewId = review.json?.data?.id;

  const duplicateReview = await request('POST', `/cafes/${newCafeId}/reviews`, {
    token: refreshedToken,
    body: { rating: 4, comment: 'Kedua' },
  });
  check('satu ulasan per kafe per pengguna (409)', duplicateReview.status === 409);

  const updateReview = await request('PUT', `/reviews/${reviewId}`, {
    token: refreshedToken,
    body: { rating: 4, comment: 'Ulasan diperbarui oleh smoke test.' },
  });
  check('PUT /reviews/:id', updateReview.status === 200 && updateReview.json.data.rating === 4);

  const myReviews = await request('GET', '/reviews/me', { token: refreshedToken });
  check('GET /reviews/me', myReviews.status === 200 && myReviews.json.data.length > 0);

  // ---------------------------------------------------------------- admin
  log('\n[7] Admin (stats, manajemen pengguna)');
  const stats = await request('GET', '/stats/summary', { token: adminToken });
  check('GET /stats/summary', stats.status === 200 && stats.json.data.summary.total_cafes > 0);

  const users = await request('GET', '/users?limit=5', { token: adminToken });
  check('GET /users', users.status === 200 && users.json.data.length > 0);

  const createdUser = await request('POST', '/users', {
    token: adminToken,
    body: {
      name: 'Pengguna Uji',
      email: `uji${Date.now()}@nongskuy.id`,
      password: 'UjiTest123',
      role: 'USER',
    },
  });
  check('POST /users', createdUser.status === 201);
  const createdUserId = createdUser.json?.data?.id;

  const updatedUser = await request('PUT', `/users/${createdUserId}`, {
    token: adminToken,
    body: { name: 'Pengguna Uji Diubah', role: 'ADMIN' },
  });
  check('PUT /users/:id', updatedUser.status === 200 && updatedUser.json.data.role === 'ADMIN');

  // ---------------------------------------------------------------- cleanup
  log('\n[8] Pembersihan data uji (DELETE)');
  check(
    'DELETE peserta',
    (await request('DELETE', `/plans/${newPlanId}/participants/${participantId}`, {
      token: refreshedToken,
    })).status === 200,
  );
  check(
    'DELETE /reviews/:id',
    (await request('DELETE', `/reviews/${reviewId}`, { token: refreshedToken })).status === 200,
  );
  check(
    'DELETE /plans/:id',
    (await request('DELETE', `/plans/${newPlanId}`, { token: refreshedToken })).status === 200,
  );
  check(
    'DELETE /cafes/:id',
    (await request('DELETE', `/cafes/${newCafeId}`, { token: adminToken })).status === 200,
  );
  check(
    'DELETE /users/:id',
    (await request('DELETE', `/users/${createdUserId}`, { token: adminToken })).status === 200,
  );

  const validation = await request('POST', '/auth/register', {
    body: { name: 'A', email: 'bukan-email', password: '123' },
  });
  check('validasi server menolak input salah (400)', validation.status === 400);
  check('detail kesalahan per field dikirim', Array.isArray(validation.json?.errors));

  // ---------------------------------------------------------------- ringkasan
  log('\n====================================================');
  log(`Total: ${passed + failed} pengujian | Lulus: ${passed} | Gagal: ${failed}`);
  if (failed > 0) {
    log('Pengujian gagal:');
    failures.forEach((item) => log(`  - ${item}`));
  }
  log('====================================================');

  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error('Smoke test error:', error);
  process.exit(1);
});
