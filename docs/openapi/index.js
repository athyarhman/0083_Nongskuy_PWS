'use strict';

const { schemas, parameters, responses, securitySchemes } = require('./components');
const healthPaths = require('./paths/health.paths');
const authPaths = require('./paths/auth.paths');
const userPaths = require('./paths/users.paths');
const cafePaths = require('./paths/cafes.paths');
const planPaths = require('./paths/plans.paths');
const reviewPaths = require('./paths/reviews.paths');
const statsPaths = require('./paths/stats.paths');

const description = `
REST API **Nongskuy** untuk aplikasi nongkrong di Yogyakarta: pengguna membuat rencana nongkrong di kafe,
mengajukan diri sebagai peserta, dan menulis ulasan kafe.

### Fitur utama
- **Autentikasi & sesi** — registrasi, login, JWT access token (15 menit), refresh token (7 hari) yang dirotasi setiap dipakai, logout, profil, ubah password, unggah foto profil.
- **Otorisasi berbasis peran** — peran \`ADMIN\` dan \`USER\`; pemeriksaan peran dan kepemilikan data dilakukan di server.
- **Kafe** — CRUD (khusus ADMIN untuk tulis), pencarian, filter, urutan, dan **Location Based Service** (kafe terdekat dengan rumus Haversine).
- **Rencana nongkrong** — CRUD, filter, pencarian, ubah status, dan pengelolaan peserta (ajukan, setujui/tolak, keluarkan) dengan transaksi kuota.
- **Ulasan** — satu ulasan per pengguna per kafe; rating rata-rata kafe dihitung ulang otomatis.
- **Dasbor admin** — statistik ringkas dan manajemen pengguna.

### Format respons
Semua endpoint membalas JSON dengan amplop seragam:

\`\`\`json
{ "success": true, "message": "Pesan", "data": { }, "meta": { } }
\`\`\`

Bila gagal: \`{ "success": false, "message": "Pesan", "errors": [{ "field": "...", "message": "..." }] }\`.

### Alur autentikasi di Swagger UI
1. Jalankan \`POST /api/auth/login\` memakai akun demo, misalnya \`admin@nongskuy.id\` / \`Admin123\` atau \`gardian@nongskuy.id\` / \`Gardian123\`.
2. Salin \`data.accessToken\` dari respons.
3. Klik tombol **Authorize** di kanan atas, tempelkan access token, lalu **Authorize**.
4. Endpoint bertanda gembok sekarang dapat dicoba langsung dari halaman ini.
`;

const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Nongskuy REST API',
    version: '1.0.0',
    description: description.trim(),
    contact: {
      name: 'Gardian Athoya Rahman (20240140083)',
    },
    license: {
      name: 'ISC',
    },
  },
  servers: [
    {
      url: '/',
      description: 'Host aktif (relatif terhadap alamat Swagger UI ini dibuka)',
    },
    {
      url: 'http://localhost:3000',
      description: 'Lokal (development)',
    },
    {
      url: 'https://0083-nongskuy-pws.vercel.app',
      description: 'Production (contoh alamat Vercel — sesuaikan dengan hasil deployment)',
    },
  ],
  tags: [
    { name: 'Health', description: 'Pemeriksaan kesehatan server dan database' },
    { name: 'Auth', description: 'Registrasi, login, JWT, refresh token, dan profil pengguna' },
    { name: 'Cafes', description: 'Kafe: CRUD, pencarian, filter, dan kafe terdekat' },
    { name: 'Plans', description: 'Rencana nongkrong: CRUD, filter, dan status' },
    { name: 'Participants', description: 'Peserta rencana nongkrong: ajukan, setujui/tolak, keluarkan' },
    { name: 'Reviews', description: 'Ulasan kafe dan ulasan milik pengguna' },
    { name: 'Users (Admin)', description: 'Manajemen pengguna (khusus ADMIN)' },
    { name: 'Stats (Admin)', description: 'Ringkasan dasbor (khusus ADMIN)' },
  ],
  paths: {
    ...healthPaths,
    ...authPaths,
    ...cafePaths,
    ...planPaths,
    ...reviewPaths,
    ...userPaths,
    ...statsPaths,
  },
  components: {
    securitySchemes,
    schemas,
    parameters,
    responses,
  },
};

module.exports = openapiSpec;
