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
  penanganan error terpusat, HTTP status code tepat, rate pembatasan tidak
  diperlukan, secret melalui environment variable, `.env` tidak di-commit.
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
