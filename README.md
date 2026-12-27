# Nongskuy REST API — Final Project Pengembangan Web Service

Backend **REST API** untuk **Nongskuy**, aplikasi ajakan nongkrong dan eksplorasi
kafe di Yogyakarta. Project ini merupakan Final Project mata kuliah
**Pengembangan Web Service** dengan tema aplikasi Mobile (PAM) Nongskuy, dibangun
menggunakan **Node.js, Express.js, PostgreSQL, Sequelize, JWT, Multer, dan
Swagger/OpenAPI**, serta siap di-deploy ke **Vercel + Supabase**.

| Item | Keterangan |
| --- | --- |
| Nama | Gardian Athoya Rahman |
| NIM | 20240140083 |
| Mata Kuliah | Pengembangan Web Service |
| Nama Project | Nongskuy REST API |
| Nama Repositori | `0083_Nongskuy_PWS` |
| Tema Mobile | Nongskuy (Praktikum Aplikasi Mobile) |

## Tautan Pengumpulan

> Ganti placeholder di bawah setelah repositori di-push, Vercel di-deploy, dan
> dokumen ERD/Use Case disalin ke Google Docs (lihat
> [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) bagian 8).

| Keperluan | Tautan |
| --- | --- |
| Repositori GitHub | `https://github.com/<username>/0083_Nongskuy_PWS` |
| Backend Online (Vercel) | `https://<domain-vercel>.vercel.app` |
| Swagger UI Online | `https://<domain-vercel>.vercel.app/api-docs` |
| ERD (Google Docs) | `https://docs.google.com/document/d/<ID_DOKUMEN_ERD>/edit` |
| Use Case Diagram (Google Docs) | `https://docs.google.com/document/d/<ID_DOKUMEN_USE_CASE>/edit` |

Dokumen pendukung di repositori:

| Dokumen | Isi |
| --- | --- |
| [Swagger UI lokal](http://localhost:3000/api-docs) | Dokumentasi interaktif 36 operasi API (setelah `npm start`) |
| [`docs/API.md`](docs/API.md) | Panduan penggunaan API, parameter, contoh respons, status code |
| [`docs/ERD.md`](docs/ERD.md) | ERD Mermaid, rincian 6 tabel, relasi, CHECK, trigger, index, seed |
| [`docs/USE_CASE.md`](docs/USE_CASE.md) | Use case diagram, aktor, skenario utama, keterlacakan SRS |
| [`docs/ANALISIS_PPT.md`](docs/ANALISIS_PPT.md) | Pemetaan ketentuan 18 slide PPT ke implementasi |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Langkah deploy GitHub, Supabase, Vercel, Storage, troubleshooting |
| [`docs/PENGUJIAN.md`](docs/PENGUJIAN.md) | Laporan pengujian 40 smoke test + 113 kasus tepi + verifikasi skema |

## Deskripsi Project

**Nongskuy** membantu pengguna menemukan kafe di Yogyakarta dan membuat ajakan
nongkrong bersama orang lain. Pengguna dapat mencari kafe (termasuk kafe
terdekat berbasis lokasi), membuat rencana nongkrong, mengajukan diri sebagai
peserta, disetujui/ditolak oleh pembuat rencana, lalu menulis ulasan dan rating
untuk kafe yang dikunjungi. Admin mengelola data kafe, akun pengguna, dan
memantau ringkasan dasbor.

Backend ini mengimplementasikan kontrak API yang dipakai aplikasi Android
Nongskuy (format `camelCase`, amplop respons seragam) dan seluruh kebutuhan
fungsional pada SRS Nongskuy, tanpa menambah fitur di luar cakupan.

## Fitur

### 1. Kesesuaian dengan Ketentuan Fungsional PPT

| Kategori | Ketentuan Minimal | Implementasi |
| --- | --- | --- |
| Authentication | Register, login, JWT access token, refresh token | Register & login (`bcrypt` 10 putaran), access token JWT 15 menit, refresh token JWT 7 hari (hash SHA-256 di database, rotasi sekali pakai, deteksi pemakaian ulang → cabut semua sesi), logout, profil, ganti password |
| Authorization | Role/permission based (minimal 1 role) | Peran `ADMIN` dan `USER`; middleware `authenticate`, `optionalAuth`, `requireRole('ADMIN')`; pemeriksaan kepemilikan (host rencana, pemilik ulasan, peserta) → `403` |
| Database | Minimal 4 entitas utama saling berelasi | 6 tabel: `users`, `cafes`, `hangout_plans`, `plan_participants` (entitas utama & relasi N:M), `reviews`, `refresh_tokens` (pendukung); 9 foreign key, 9 CHECK, 4 trigger `updated_at`, 12 index bernama |
| Features | Minimal 5 fitur dengan CRUDS lengkap | 5 modul: **kafe, rencana nongkrong, peserta rencana, ulasan, pengguna** (lihat tabel di bawah) |
| REST API | Endpoint dengan respons JSON | 35 endpoint fitur + `GET /api/health` = **36 operasi**; amplop sukses `{ success, message, data, meta? }` dan error `{ success: false, message, errors? }` |
| File Storage (opsional) | Upload dan akses file melalui backend | `POST /api/auth/me/avatar` (Multer, JPG/PNG/WEBP maks. 5 MB, nama acak); akses `/uploads/<nama>` (driver `local`) atau Supabase Storage publik (driver `supabase`) |

### 2. Lima Fitur CRUDS

| # | Fitur | Create | Read | Update | Delete | Search / Filter |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Kafe | `POST /api/cafes` (ADMIN) | `GET /api/cafes`, `/api/cafes/:id`, `/api/cafes/nearby` | `PUT /api/cafes/:id` (ADMIN) | `DELETE /api/cafes/:id` (ADMIN) | `q` (nama/alamat/kecamatan), `district`, `priceRange`, `sort=name\|distance\|rating\|newest`, LBS Haversine |
| 2 | Rencana Nongkrong | `POST /api/plans` | `GET /api/plans`, `/api/plans/:id` | `PUT /api/plans/:id`, `PATCH /api/plans/:id/status` (host/ADMIN) | `DELETE /api/plans/:id` (host/ADMIN) | `q` (judul/deskripsi/nama kafe), `status`, `cafeId`, `hostId`, `mine`, `joined`, `upcoming`, `sort` |
| 3 | Peserta Rencana | `POST /api/plans/:id/participants` | `GET /api/plans/:id/participants` | `PATCH /api/plans/:id/participants/:participantId` (APPROVED/REJECTED) | `DELETE /api/plans/:id/participants/:participantId` | Visibilitas non-host hanya `APPROVED`; filter `joined=true`; pencarian berdasarkan rencana (`:id`) |
| 4 | Ulasan | `POST /api/cafes/:id/reviews` | `GET /api/cafes/:id/reviews`, `GET /api/reviews/me` | `PUT /api/reviews/:id` (pemilik/ADMIN) | `DELETE /api/reviews/:id` (pemilik/ADMIN) | `q` (komentar/nama pengulas), `meta.averageRating` |
| 5 | Pengguna (Admin) | `POST /api/users` | `GET /api/users`, `/api/users/:id`, `/api/auth/me` | `PUT /api/users/:id`, `PATCH /api/auth/me` | `DELETE /api/users/:id` (bukan akun sendiri) | `q` (nama/email), filter `role` |

### 3. Fitur Pendukung Sesuai SRS

- **Location Based Service**: `GET /api/cafes/nearby` menghitung jarak Haversine
  di PostgreSQL (default radius 25 km, urut terdekat) dan `distanceKm` pada
  daftar/detail kafe serta rencana.
- **Kuota peserta aman terhadap permintaan bersamaan**: transaksi Sequelize +
  `SELECT ... FOR UPDATE`; status rencana otomatis `OPEN ↔ FULL` mengikuti
  jumlah peserta `APPROVED`.
- **Rating kafe terdenormalisasi**: `ratingAvg` (2 desimal) dan `ratingCount`
  selalu dihitung ulang dengan agregat SQL setelah ulasan dibuat, diubah, atau
  dihapus.
- **Pengelolaan berkas**: unggah avatar dengan validasi MIME & ukuran, nama
  berkas acak, serta abstraksi penyimpanan `local`/`supabase`.
- **Dasbor admin**: `GET /api/stats/summary` berisi ringkasan jumlah data,
  rencana per status, kafe teratas, dan rencana terbaru.
- **Keamanan & kualitas**: validasi input per field (`400` + `errors[]`),
  penanganan error terpusat, HTTP status code tepat, secret melalui environment
  variable, dan `.env` tidak di-commit.
- **Dokumentasi & pengujian**: Swagger UI `/api-docs` (OpenAPI 3.0.3, 22 path,
  36 operasi, 53 schema, Bearer auth), `npm run smoke-test` (40 pemeriksaan),
  dan laporan pengujian kasus tepi.

## Teknologi yang Digunakan

| Kategori | Teknologi |
| --- | --- |
| Runtime & Bahasa | Node.js ≥ 18, JavaScript (CommonJS) |
| Framework Web | Express.js 4 |
| Database & ORM | PostgreSQL 18 (lokal) / Supabase PostgreSQL (produksi), Sequelize 6, `pg`, `pg-hstore` |
| Autentikasi | `jsonwebtoken` (access + refresh token), `bcryptjs` (10 salt rounds) |
| Upload Berkas | Multer 2 (disk/memory storage), Supabase Storage REST API |
| Dokumentasi API | OpenAPI 3.0.3 programatik, `swagger-ui-express` |
| Utilitas | `dotenv`, `cors` |
| Deployment | Vercel Serverless (`@vercel/node`), Supabase (PostgreSQL + Storage), GitHub |
| Pengujian | `npm run smoke-test` (40 pemeriksaan) + pengujian kasus tepi |

## Arsitektur Backend

```text
HTTP Request
   │
   ▼
index.js ──► CORS, JSON parser (2 MB), request logger, static /uploads, Swagger UI
   │
   ▼
routes/ ──► middleware/ (authenticate, optionalAuth, requireRole, upload Multer)
   │
   ▼
controllers/ ──► validators/ (validasi input) ──► services/ (aturan bisnis, transaksi)
   │                                                   │
   │                                                   ▼
   │                                               models/ (Sequelize ORM)
   │                                                   │
   │                                                   ▼
   │                                             PostgreSQL (Supabase)
   │                                                   │
   │                         services/storage.service.js ──► Supabase Storage / uploads/
   ▼
utils/response.js (amplop JSON sukses)   middleware/error.middleware.js (error terpusat)
```

| Lapisan | Tanggung jawab |
| --- | --- |
| `config/` | `config/app.js` membaca environment variable non-database (port, JWT, upload, storage); `config/config.js` konfigurasi Sequelize `development` (`DB_*`) dan `production` (`POSTGRES_URL` + SSL). |
| `models/` | 6 model Sequelize (`User`, `RefreshToken`, `Cafe`, `HangoutPlan`, `PlanParticipant`, `Review`), asosiasi, index, dan `models/index.js` (instance `sequelize`). |
| `validators/` | Validator per resource (`auth`, `user`, `cafe`, `plan`, `review`) yang mengembalikan `errors[{ field, message }]`; pesan kesalahan konsisten dalam Bahasa Indonesia. |
| `utils/` | `ApiError`, `asyncHandler`, `jwt`, `security` (bcrypt, hash SHA-256, token acak), `validate` (helper validasi), `query` (parsing query), `response` (amplop JSON & paginasi), `serializers` (pemetaan snake_case → camelCase). |
| `middleware/` | `authenticate` & `optionalAuth` (verifikasi JWT + status akun), `requireRole` (RBAC), `upload` (Multer, MIME whitelist, 5 MB, nama acak), `requestLogger`, `notFoundHandler`, `errorHandler`. |
| `services/` | Logika bisnis: `auth`, `user`, `cafe` (Haversine), `plan` (transaksi & row lock kuota), `review` (recalculate rating), `stats`, `storage` (lokal/Supabase). |
| `controllers/` | Menerima request tervalidasi, memanggil service, mengirim respons dengan status HTTP dan pesan yang tepat. |
| `routes/` | Pemetaan endpoint ke middleware dan controller; urutan rute statis (`/nearby`, `/me`) sebelum `/:id`. |
| `docs/openapi/` | Spesifikasi OpenAPI 3.0.3 modular (`index`, `components`, `helpers`, 7 modul `paths/`) yang disajikan di `/api-docs` dan `/api-docs.json`. |
| `scripts/` | `setup-db.js` (sync model + CHECK + trigger + verifikasi), `seed.js` (data demo), `smoke-test.js` (40 pemeriksaan). |

## ERD Ringkas

```mermaid
erDiagram
    users ||--o{ refresh_tokens : "user_id (CASCADE)"
    users ||--o{ cafes : "created_by (SET NULL)"
    users ||--o{ hangout_plans : "host_id (CASCADE)"
    cafes ||--o{ hangout_plans : "cafe_id (CASCADE)"
    users ||--o{ plan_participants : "user_id (CASCADE)"
    hangout_plans ||--o{ plan_participants : "plan_id (CASCADE)"
    users ||--o{ reviews : "user_id (CASCADE)"
    cafes ||--o{ reviews : "cafe_id (CASCADE)"
    hangout_plans |o--o{ reviews : "plan_id (SET NULL)"
```

| Tabel | Peran | Kolom kunci / constraint |
| --- | --- | --- |
| `users` | Akun pengguna & admin | `email` UNIQUE, `role` CHECK `ADMIN/USER`, `is_active`, `password_hash` (bcrypt) |
| `refresh_tokens` | Sesi refresh token | `token_hash` UNIQUE (SHA-256), `expires_at`, `revoked_at`, FK `user_id` CASCADE |
| `cafes` | Data kafe & koordinat | CHECK `latitude` (-90..90), `longitude` (-180..180), `price_range` (`MURAH/SEDANG/MAHAL`), `rating_avg`, `rating_count` |
| `hangout_plans` | Rencana nongkrong | CHECK `max_participants` 2–20, `status` (`OPEN/FULL/CANCELLED/COMPLETED`), `gender_preference` (`ANY/PRIA/WANITA`) |
| `plan_participants` | Peserta rencana (N:M) | UNIQUE `(plan_id, user_id)`, CHECK `status` (`PENDING/APPROVED/REJECTED/LEFT`), `note` ≤ 255 |
| `reviews` | Ulasan & rating kafe | UNIQUE `(cafe_id, user_id)`, CHECK `rating` 1–5, `plan_id` opsional (SET NULL) |

Skema lengkap (diagram Mermaid penuh, 12 index bernama, 9 CHECK, 4 trigger
`updated_at`, 9 foreign key, aturan bisnis, data seed) ada di
[`docs/ERD.md`](docs/ERD.md).

## Struktur Folder

```text
0083_Nongskuy_PWS/
├── index.js                     # Entrypoint Express (app diekspor untuk Vercel)
├── vercel.json                  # Konfigurasi serverless Vercel (@vercel/node)
├── package.json                 # Dependensi & script npm
├── .env.example                 # Contoh environment variable (tanpa kredensial)
├── .gitignore                   # Mengabaikan .env, node_modules, uploads
├── config/
│   ├── app.js                   # Pembaca environment variable aplikasi
│   └── config.js                # Konfigurasi Sequelize development/production
├── models/
│   ├── index.js                 # Instance sequelize + asosiasi model
│   ├── user.js
│   ├── refreshToken.js
│   ├── cafe.js
│   ├── hangoutPlan.js
│   ├── planParticipant.js
│   └── review.js
├── utils/
│   ├── ApiError.js
│   ├── asyncHandler.js
│   ├── jwt.js
│   ├── query.js
│   ├── response.js
│   ├── security.js
│   ├── serializers.js
│   └── validate.js
├── validators/
│   ├── auth.validator.js
│   ├── user.validator.js
│   ├── cafe.validator.js
│   ├── plan.validator.js
│   └── review.validator.js
├── middleware/
│   ├── auth.middleware.js
│   ├── role.middleware.js
│   ├── upload.middleware.js
│   ├── requestLogger.middleware.js
│   └── error.middleware.js
├── services/
│   ├── auth.service.js
│   ├── user.service.js
│   ├── cafe.service.js
│   ├── plan.service.js
│   ├── review.service.js
│   ├── stats.service.js
│   └── storage.service.js
├── controllers/
│   ├── health.controller.js
│   ├── auth.controller.js
│   ├── user.controller.js
│   ├── cafe.controller.js
│   ├── plan.controller.js
│   ├── review.controller.js
│   └── stats.controller.js
├── routes/
│   ├── index.js
│   ├── health.routes.js
│   ├── auth.routes.js
│   ├── user.routes.js
│   ├── cafe.routes.js
│   ├── plan.routes.js
│   ├── review.routes.js
│   └── stats.routes.js
├── docs/
│   ├── openapi/                 # Spesifikasi OpenAPI 3.0.3 modular
│   ├── ANALISIS_PPT.md
│   ├── API.md
│   ├── DEPLOYMENT.md
│   ├── ERD.md
│   ├── PENGUJIAN.md
│   └── USE_CASE.md
├── scripts/
│   ├── setup-db.js              # db:setup — sync model + CHECK/trigger/index + verifikasi
│   ├── seed.js                  # db:seed — 6 user, 12 kafe, 10 rencana, 20 ulasan
│   └── smoke-test.js            # smoke-test — 40 pemeriksaan API
└── uploads/
    └── .gitkeep                 # Folder berkas lokal (driver local)
```

## Daftar Endpoint

Base URL lokal: `http://localhost:3000/api` · Swagger UI: `http://localhost:3000/api-docs`.
Rincian parameter, body, schema respons, dan contoh ada di [`docs/API.md`](docs/API.md)
serta Swagger UI.

| # | Method | Endpoint | Akses | Fungsi |
| --- | --- | --- | --- | --- |
| 1 | GET | `/api/health` | Publik | Status server & koneksi database |
| 2 | POST | `/api/auth/register` | Publik | Registrasi pengguna baru + sesi |
| 3 | POST | `/api/auth/login` | Publik | Login + sesi |
| 4 | POST | `/api/auth/refresh` | Refresh token | Rotasi refresh token |
| 5 | POST | `/api/auth/logout` | Publik | Cabut refresh token |
| 6 | GET | `/api/auth/me` | Bearer | Profil pengguna saat ini |
| 7 | PATCH | `/api/auth/me` | Bearer | Ubah nama/telepon/bio |
| 8 | POST | `/api/auth/me/avatar` | Bearer | Unggah foto profil (multipart, field `avatar`) |
| 9 | POST | `/api/auth/change-password` | Bearer | Ganti password + cabut semua sesi |
| 10 | GET | `/api/cafes` | Publik | Daftar kafe: cari, filter, urut, paginasi |
| 11 | GET | `/api/cafes/nearby` | Publik | Kafe dalam radius dari posisi pengguna (Haversine) |
| 12 | GET | `/api/cafes/:id` | Publik | Detail kafe |
| 13 | POST | `/api/cafes` | ADMIN | Tambah kafe |
| 14 | PUT | `/api/cafes/:id` | ADMIN | Ubah kafe (parsial) |
| 15 | DELETE | `/api/cafes/:id` | ADMIN | Hapus kafe |
| 16 | GET | `/api/cafes/:id/reviews` | Opsional | Daftar & cari ulasan kafe |
| 17 | POST | `/api/cafes/:id/reviews` | Bearer | Tulis ulasan kafe (1 ulasan per kafe per pengguna) |
| 18 | GET | `/api/plans` | Opsional | Daftar rencana: cari, filter, urut, paginasi |
| 19 | POST | `/api/plans` | Bearer | Buat rencana nongkrong |
| 20 | GET | `/api/plans/:id` | Opsional | Detail rencana |
| 21 | PUT | `/api/plans/:id` | Host/ADMIN | Ubah rencana (parsial) |
| 22 | DELETE | `/api/plans/:id` | Host/ADMIN | Hapus rencana |
| 23 | PATCH | `/api/plans/:id/status` | Host/ADMIN | Ubah status rencana |
| 24 | GET | `/api/plans/:id/participants` | Bearer | Daftar peserta (non-host hanya `APPROVED`) |
| 25 | POST | `/api/plans/:id/participants` | Bearer | Ajukan bergabung (`PENDING`) |
| 26 | PATCH | `/api/plans/:id/participants/:participantId` | Host/ADMIN | Setujui / tolak peserta |
| 27 | DELETE | `/api/plans/:id/participants/:participantId` | Peserta/Host/ADMIN | Keluarkan peserta / keluar sendiri |
| 28 | GET | `/api/reviews/me` | Bearer | Daftar ulasan milik sendiri |
| 29 | PUT | `/api/reviews/:id` | Pemilik/ADMIN | Ubah ulasan (hitung ulang rating kafe) |
| 30 | DELETE | `/api/reviews/:id` | Pemilik/ADMIN | Hapus ulasan (hitung ulang rating kafe) |
| 31 | GET | `/api/users` | ADMIN | Daftar pengguna: cari, filter peran |
| 32 | POST | `/api/users` | ADMIN | Buat akun pengguna |
| 33 | GET | `/api/users/:id` | ADMIN | Detail pengguna |
| 34 | PUT | `/api/users/:id` | ADMIN | Ubah pengguna (termasuk `isActive`, `role`) |
| 35 | DELETE | `/api/users/:id` | ADMIN | Hapus pengguna (tidak boleh akun sendiri) |
| 36 | GET | `/api/stats/summary` | ADMIN | Ringkasan dasbor admin |

## Cara Menjalankan di Lokal

### Prasyarat

- **Node.js ≥ 18** dan npm.
- **PostgreSQL** berjalan di komputer (default `localhost:5432`). Database
  `nongskuy` tidak perlu dibuat manual — `npm run db:setup` membuatnya bila
  belum ada.
- Git (opsional untuk clone).

### Langkah

```powershell
# 1) Masuk ke folder project
cd "C:\Users\FSOS\Documents\Default Project\0083_Nongskuy_PWS"

# 2) Pasang dependensi
npm install

# 3) Salin konfigurasi contoh lalu sesuaikan kredensial PostgreSQL lokal
Copy-Item .env.example .env
notepad .env

# 4) Buat database + tabel + index + CHECK + trigger, lalu isi data demo
npm run db:setup
npm run db:seed
#    (atau sekaligus: npm run db:reset)

# 5) Jalankan server (port 3000)
npm start
```

Buka:

- Swagger UI: <http://localhost:3000/api-docs>
- OpenAPI JSON: <http://localhost:3000/api-docs.json>
- Health check: <http://localhost:3000/api/health>

Contoh isi `.env` lokal (jangan di-commit):

```dotenv
NODE_ENV=development
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=5432
DB_USER=postgres
DB_PASS=postgres
DB_DATABASE=nongskuy
DB_DIALECT=postgres
JWT_ACCESS_SECRET=rahasia-access-lokal-yang-panjang
JWT_REFRESH_SECRET=rahasia-refresh-lokal-yang-berbeda
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_DAYS=7
PUBLIC_BASE_URL=
UPLOAD_DIR=uploads
STORAGE_DRIVER=local
```

### Environment Variable

| Variabel | Default / Contoh | Wajib | Keterangan |
| --- | --- | --- | --- |
| `NODE_ENV` | `development` | tidak | `production` dipakai di Vercel (mengaktifkan `POSTGRES_URL`, SSL, dan mewajibkan JWT secret). |
| `PORT` | `3000` | tidak | Port server lokal. |
| `DB_HOST` | `127.0.0.1` | development | Host PostgreSQL lokal. |
| `DB_PORT` | `5432` | development | Port PostgreSQL lokal. |
| `DB_USER` | `postgres` | development | Pengguna PostgreSQL lokal. |
| `DB_PASS` | `postgres` (contoh) | development | Password PostgreSQL lokal; sesuaikan dengan milikmu. |
| `DB_DATABASE` | `nongskuy` | development | Nama database (dibuat otomatis oleh `db:setup` bila belum ada). |
| `DB_DIALECT` | `postgres` | tidak | Dialek Sequelize. |
| `POSTGRES_URL` | `postgresql://...pooler.supabase.com:5432/postgres?sslmode=require` | production | Connection string Supabase (mode production). |
| `JWT_ACCESS_SECRET` | string acak panjang | production | Secret access token; di production wajib diisi. |
| `JWT_REFRESH_SECRET` | string acak panjang (berbeda) | production | Secret refresh token; di production wajib diisi. |
| `JWT_ACCESS_EXPIRES` | `15m` | tidak | Umur access token. |
| `JWT_REFRESH_DAYS` | `7` | tidak | Umur refresh token (hari). |
| `PUBLIC_BASE_URL` | kosong | tidak | Basis URL avatar driver `local`; mis. `http://10.0.2.2:3000` untuk emulator Android. |
| `UPLOAD_DIR` | `uploads` | tidak | Folder berkas lokal (driver `local`). |
| `STORAGE_DRIVER` | `local` | tidak | `local` atau `supabase` (wajib `supabase` di Vercel). |
| `SUPABASE_URL` | `https://<ref>.supabase.co` | jika `supabase` | Project URL Supabase. |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJ...` | jika `supabase` | Service role key (rahasia). |
| `SUPABASE_BUCKET` | `nongskuy` | tidak | Nama bucket Storage publik. |

`.env` sudah masuk `.gitignore`; repositori hanya menyimpan `.env.example`
tanpa kredensial asli.

### Script npm

| Perintah | Fungsi |
| --- | --- |
| `npm start` | Menjalankan server (`node index.js`) pada port `3000`. |
| `npm run dev` | Menjalankan server dengan `nodemon` (auto-reload). |
| `npm run db:setup` | Membuat database (development) lalu `sequelize.sync({ force: true })`, menambahkan 9 CHECK, `set_updated_at()`, 4 trigger, default timestamp, dan memverifikasi 12 index. |
| `npm run db:seed` | Mengosongkan tabel (`TRUNCATE ... RESTART IDENTITY CASCADE`) lalu mengisi data demo dalam satu transaksi. |
| `npm run db:reset` | `db:setup` dilanjutkan `db:seed`. |
| `npm run smoke-test` | Menjalankan 40 pemeriksaan API terhadap server yang aktif (`SMOKE_BASE_URL`, default `http://127.0.0.1:3000/api`). |

> **Perhatian:** `db:setup` / `db:reset` menghapus lalu membangun ulang seluruh
> tabel. Jangan dijalankan pada database yang datanya ingin dipertahankan.

### Akun Demo (Hasil `npm run db:seed`)

| Peran | Nama | Email | Password |
| --- | --- | --- | --- |
| ADMIN | Admin Nongskuy | `admin@nongskuy.id` | `Admin123` |
| USER | Gardian Athoya Rahman | `gardian@nongskuy.id` | `Gardian123` |
| USER | Sinta Maharani | `sinta@nongskuy.id` | `Sinta123` |
| USER | Bagas Prakoso | `bagas@nongskuy.id` | `Bagas123` |
| USER | Nabila Rahmawati | `nabila@nongskuy.id` | `Nabila123` |
| USER | Rangga Wijaya | `rangga@nongskuy.id` | `Rangga123` |

Data seed lain: 12 kafe di Yogyakarta, 10 rencana nongkrong (8 `OPEN`,
1 `FULL`, 1 `COMPLETED`), 15 peserta, dan 20 ulasan.

## Cara Menggunakan API

### Alur di Swagger UI

1. Buka `http://localhost:3000/api-docs` (atau `https://<domain-vercel>/api-docs`).
2. Jalankan **Auth → `POST /api/auth/login`** dengan akun demo di atas.
3. Salin `data.accessToken` dari respons.
4. Klik tombol **Authorize** di kanan atas, tempel token (tanpa kata `Bearer`),
   lalu klik **Authorize**.
5. Seluruh endpoint bergembok dapat diuji dengan **Try it out → Execute**.
   Endpoint publik tetap dapat dipanggil tanpa token; endpoint terproteksi tanpa
   token tetap membalas `401`.

### Contoh dengan curl

```bash
# 1) Login sebagai pengguna
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"gardian@nongskuy.id","password":"Gardian123"}'

# 2) Cari kafe terdekat dari titik UGM (endpoint publik)
curl "http://localhost:3000/api/cafes/nearby?lat=-7.7829&lng=110.3671&radiusKm=25&limit=5"

# 3) Buat rencana nongkrong (ganti <ACCESS_TOKEN>)
curl -X POST http://localhost:3000/api/plans \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Nongkrong sore di Moka","description":"Ngobrol santai","cafeId":3,"scheduledAt":"2026-12-29T10:00:00.000Z","maxParticipants":4,"genderPreference":"ANY"}'

# 4) Unggah foto profil (multipart, field avatar)
curl -X POST http://localhost:3000/api/auth/me/avatar \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -F "avatar=@foto.jpg"

# 5) Refresh token
curl -X POST http://localhost:3000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"<REFRESH_TOKEN>"}'
```

Format respons seragam:

```json
{ "success": true, "message": "Daftar kafe berhasil dimuat", "data": [], "meta": {} }
{ "success": false, "message": "Data kafe belum valid", "errors": [{ "field": "name", "message": "..." }] }
```

Base URL untuk aplikasi Android: `http://10.0.2.2:3000/api` (emulator, lokal)
atau `https://<domain-vercel>/api` (produksi). Panduan lengkap parameter, body,
dan status code ada di [`docs/API.md`](docs/API.md) dan Swagger UI.

## Pengujian

```powershell
# Pastikan database sudah di-seed dan server berjalan (npm start)
npm run smoke-test
```

Hasil pengujian terakhir di lingkungan lokal:

| Pengujian | Hasil |
| --- | --- |
| `npm run db:setup` (skema + verifikasi) | Lulus — 6 tabel, 12 index bernama, 9 CHECK, 4 trigger, 9 FK |
| `npm run db:seed` | Lulus — 6 user, 12 kafe, 10 rencana, 15 peserta, 20 ulasan |
| `npm run smoke-test` | **40/40 lulus** (health, auth, rotasi refresh token, RBAC, CRUDS kafe/rencana/peserta/ulasan/pengguna, statistik, validasi) |
| Kasus tepi (ad-hoc) | **113/113 lulus** (validasi, 401/403/404/409, upload avatar, ganti password, visibilitas peserta, kuota, rating ulang, filter, dsb.) |
| Uji konkurensi kuota | Lulus — dua persetujuan bersamaan: satu `200`, satu `409`, `approvedCount` tetap sesuai kuota |
| OpenAPI | 22 path, 36 operasi, 53 schema, 263 `$ref` valid, `bearerAuth` |

Rincian lengkap ada di [`docs/PENGUJIAN.md`](docs/PENGUJIAN.md). Untuk menguji
server online, arahkan `SMOKE_BASE_URL` ke URL Vercel (lihat
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)).

## Deployment (Ringkas)

Konfigurasi produksi sudah tersedia di repositori:

- `vercel.json` — build `@vercel/node` dari `index.js`, rewrite seluruh rute
  ke Express, `module.exports = app` (server hanya `listen` saat dijalankan
  langsung).
- `config/config.js` — mode `production` memakai `POSTGRES_URL` + SSL
  (`rejectUnauthorized: false`) dan pool kecil untuk serverless; `models/index.js`
  menghapus parameter `sslmode` agar kompatibel dengan `pg` di Vercel.
- `services/storage.service.js` — driver `supabase` (Multer `memoryStorage` →
  Supabase Storage → URL publik) untuk lingkungan serverless yang filesystem-nya
  read-only; driver `local` untuk pengembangan.
- `config/app.js` — mode production mewajibkan `JWT_ACCESS_SECRET` dan
  `JWT_REFRESH_SECRET`.

Ringkasan langkah (panduan rinci di [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)):

1. **GitHub** — buat repositori `0083_Nongskuy_PWS`, tambahkan remote, lalu
   push riwayat commit secara bertahap tanpa squash/force-push.
2. **Supabase PostgreSQL** — buat project, salin connection string pooler ke
   `POSTGRES_URL`, jalankan `npm run db:setup` dan `npm run db:seed` dengan
   `NODE_ENV=production` dari komputer lokal (hanya saat inisialisasi/reset).
3. **Supabase Storage** — buat bucket publik `nongskuy` untuk foto profil.
4. **Vercel** — import repositori, isi environment variable
   `NODE_ENV=production`, `POSTGRES_URL`, `JWT_ACCESS_SECRET`,
   `JWT_REFRESH_SECRET`, `STORAGE_DRIVER=supabase`, `SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET=nongskuy`, lalu deploy.
5. **Verifikasi online** — cek `/api/health`, buka `/api-docs`, uji alur
   **Authorize**, unggah avatar, dan jalankan
   `SMOKE_BASE_URL=https://<domain-vercel>/api npm run smoke-test`.

| Lingkungan | Server | Database | Berkas avatar |
| --- | --- | --- | --- |
| Lokal | `npm start` (`http://localhost:3000`) | PostgreSQL lokal (`DB_*`) | `uploads/` (`STORAGE_DRIVER=local`) |
| Produksi | Vercel (`index.js`) | Supabase (`POSTGRES_URL`) | Supabase Storage (`STORAGE_DRIVER=supabase`) |

> Deployment online membutuhkan akun GitHub, Supabase, dan Vercel milik
> mahasiswa. Semua konfigurasi kode sudah siap; ikuti `docs/DEPLOYMENT.md`,
> lalu isi tautan pada bagian **Tautan Pengumpulan** di atas.

## Keamanan

- Password di-hash dengan **bcrypt 10 salt rounds** dan tidak pernah
  dikembalikan pada respons API.
- Access token JWT berumur **15 menit**; refresh token berumur **7 hari**
  disimpan sebagai **hash SHA-256** di `refresh_tokens`, dirotasi setiap
  pemakaian, dan dicabut saat logout/ganti password/akun dinonaktifkan.
- Refresh token bertanda tangan sah yang tidak dikenali di database memicu
  **pencabutan seluruh sesi** pengguna; pemakaian ulang token yang sudah
  dicabut ditolak `401` tanpa mengganggu sesi lain.
- Otorisasi berlapis: **peran** (`ADMIN`/`USER`) di server dan **kepemilikan**
  data (host rencana, pemilik ulasan, peserta) → `403`.
- Akun dengan `is_active = false` ditolak saat login (`403`) dan seluruh refresh
  token-nya dicabut.
- Validasi input di lapisan validator + `CHECK` constraint database; kesalahan
  dibalas `400` dengan `errors[{ field, message }]`.
- Upload avatar dibatasi MIME JPG/PNG/WEBP, maksimal 5 MB, nama berkas acak
  (nama asli tidak dipakai), dan tidak ada endpoint unggah foto kafe.
- Semua query memakai Sequelize query builder/binding parameter; ekspresi
  Haversine hanya memakai koordinat yang sudah divalidasi numerik dan dibatasi
  rentangnya.
- Error handler terpusat menerjemahkan `ApiError`, `SequelizeValidationError`,
  kode PostgreSQL `23505`/`23503`/`22P02`, `MulterError`, JSON rusak, dan
  payload berlebih; detail internal/stack tidak dikirim di production.
- Tidak ada kredensial di repositori: `.env` di-`.gitignore`, hanya
  `.env.example` yang di-commit; mode production mewajibkan secret dari
  environment variable.

## Log Progress Mingguan

Project dikerjakan bertahap per fitur; riwayat commit lokal dibuat per
komponen (bukan satu commit sekaligus) dan siap di-push bertahap ke GitHub.
Perbarui tabel ini setiap minggu selama masa pengerjaan/presentasi.

| Minggu | Fokus | Aktivitas & keluaran | Status |
| --- | --- | --- | --- |
| 1 (14–17 Des 2026) | Analisis kebutuhan, perancangan & fondasi backend | Membaca PPT Final Project dan SRS Nongskuy; menelaah kontrak API lama & DTO aplikasi Android; merancang 6 tabel, relasi, 12 index, 9 CHECK, trigger; inisialisasi project `0083_Nongskuy_PWS`, konfigurasi database & aplikasi, model Sequelize + asosiasi, utilitas, validator, middleware (JWT, RBAC, Multer, error handler), service, dan controller | Selesai |
| 2 (19–22 Des 2026) | Routing, Swagger, skrip database & pengujian | Routes API, dokumentasi OpenAPI 3.0.3 (22 path, 36 operasi, Bearer auth), entrypoint Express + Swagger UI + konfigurasi Vercel, perbaikan index snake_case; `setup-db.js` (sync + CHECK + trigger + verifikasi index), `seed.js` (6 user, 12 kafe, 10 rencana, 15 peserta, 20 ulasan), `smoke-test.js` (40 pemeriksaan); dokumentasi ERD, Use Case, dan Analisis PPT | Selesai |
| 3 (24–26 Des 2026) | Dokumentasi API, deployment & laporan pengujian | `docs/API.md`, `docs/DEPLOYMENT.md`, perbaikan security OpenAPI, pembaruan analisis, `docs/PENGUJIAN.md` (40 smoke test, 113 kasus tepi, uji konkurensi kuota); README bagian identitas/fitur/teknologi serta arsitektur/ERD/daftar endpoint | Selesai |
| 4 (27–28 Des 2026) | Penyelesaian README & verifikasi akhir | README cara menjalankan, akun demo, penggunaan API, pengujian, deployment, keamanan, log progress, panduan demo; verifikasi skema database, seed, 40 smoke test, 113 kasus tepi, uji konkurensi kuota, dan OpenAPI | Selesai (lokal) |
| Lanjutan | Publikasi & presentasi | Push bertahap ke GitHub `0083_Nongskuy_PWS`; setup Supabase (database + bucket Storage); deploy Vercel; isi tautan pengumpulan; latihan demo API & wawancara teknis | Menunggu akun mahasiswa |

> Riwayat commit lokal dibuat bertahap sesuai tahapan di atas. Sesuai arahan
> PPT, lakukan push ke GitHub secara bertahap (lihat `docs/DEPLOYMENT.md`
> bagian 3) dan perbarui baris log mingguan ini pada setiap perkembangan
> berikutnya.

## Panduan Demo & Persiapan Wawancara

Saran alur presentasi 15–30 menit:

1. **Arsitektur (3 menit)** — jelaskan alur
   `routes → middleware → controllers → services → models (Sequelize) → PostgreSQL`,
   peran `config/`, `utils/`, `validators/`, dan `docs/openapi/`.
2. **ERD & basis data (3 menit)** — 6 tabel, 4 entitas utama + 2 pendukung,
   relasi N:M `plan_participants`, FK CASCADE/SET NULL, CHECK, trigger
   `updated_at`, 12 index; tunjukkan `docs/ERD.md`.
3. **Demo Swagger & autentikasi (5 menit)** — buka `/api-docs`, login
   `gardian@nongskuy.id`, **Authorize**; tunjukkan endpoint tanpa token `401`
   dan USER ke `/api/users` `403`; login admin lalu `GET /api/users`.
4. **CRUDS & LBS (5 menit)** — `GET /api/cafes?q=kopi&sort=rating`,
   `GET /api/cafes/nearby?lat=-7.7829&lng=110.3671`, tambah kafe sebagai admin,
   cari rencana, buat rencana sebagai `gardian`, lalu `sinta` mengajukan
   bergabung; tampilkan daftar peserta sebagai host (`PENDING`,
   `canManage=true`) dan sebagai non-host (hanya `APPROVED`); setujui peserta
   sampai status `FULL`; coba persetujuan berikutnya → `409`.
5. **Ulasan & berkas (3 menit)** — buat/ubah/hapus ulasan dan tunjukkan
   `ratingAvg`/`ratingCount` berubah; unggah avatar (driver `supabase` bila
   online) dan buka URL publiknya.
6. **Keamanan & pengujian (3 menit)** — rotasi refresh token, token lama `401`,
   ganti password mencabut sesi, `npm run smoke-test` 40/40, ringkas
   `docs/PENGUJIAN.md`.
7. **Deployment & tanya jawab (5–8 menit)** — tunjukkan endpoint online dan
   Swagger online di Vercel, jelaskan `vercel.json`, `POSTGRES_URL` Supabase,
   serta `docs/ANALISIS_PPT.md` sebagai pemetaan ketentuan.

## Status Kesesuaian Pengumpulan

| Ketentuan | Status |
| --- | --- |
| Backend Node.js + Express.js, PostgreSQL + Sequelize | Selesai |
| Auth: register, login, access JWT, refresh token (rotasi + reuse detection) | Selesai |
| Authorization: peran `ADMIN`/`USER` + kepemilikan data | Selesai |
| Database: 6 tabel (4 entitas utama + 2 pendukung), 9 FK, 12 index, 9 CHECK, 4 trigger | Selesai |
| 5 fitur CRUDS lengkap (kafe, rencana, peserta, ulasan, pengguna) | Selesai |
| REST API JSON 36 operasi (35 fitur + health) | Selesai |
| File storage: unggah avatar + akses berkas, driver lokal & Supabase Storage | Selesai |
| Validasi input, HTTP status code, error handling terpusat, env tanpa kredensial | Selesai |
| Swagger UI `/api-docs` (OpenAPI 3.0.3, 36 operasi, Bearer auth) | Selesai |
| Pengujian: smoke test 40/40, kasus tepi 113/113, konkurensi kuota, verifikasi skema | Selesai |
| Riwayat commit bertahap ≥ 25 commit di repositori lokal | Selesai (`git log --oneline`) |
| Dokumentasi: ERD, Use Case, Analisis PPT, API, Pengujian, Deployment, README | Selesai |
| Push ke GitHub `0083_Nongskuy_PWS` (bertahap) | Perlu akun GitHub — ikuti `docs/DEPLOYMENT.md` |
| Deploy Vercel + Supabase PostgreSQL + Supabase Storage | Perlu akun Supabase & Vercel — ikuti `docs/DEPLOYMENT.md` |
| Salin ERD & Use Case ke Google Docs dan ganti tautan placeholder | Perlu akun Google — lihat `docs/ERD.md` & `docs/USE_CASE.md` |

---

Dibuat oleh **Gardian Athoya Rahman (20240140083)** untuk Final Project
Pengembangan Web Service 2026 — tema Mobile PAM **Nongskuy**.
