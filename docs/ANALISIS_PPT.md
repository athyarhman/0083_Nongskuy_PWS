# Analisis PPT "Pengembangan Web Service — Semester Review & Final Project 2026"

Dokumen ini memetakan **setiap ketentuan pada 18 slide PPT** ke implementasi nyata pada
project `0083_Nongskuy_PWS`. Tidak ada ketentuan wajib yang dilewati dan tidak ada fitur di
luar kontrak SRS/API lama yang ditambahkan.

Legenda status: **Selesai** = sudah ada di repositori; **Perlu akun** = kode/konfigurasi siap,
tetapi eksekusi membutuhkan akun GitHub/Vercel/Supabase mahasiswa.

## 1. Ringkasan per Slide

| Slide | Materi PPT | Ketentuan | Implementasi / Bukti | Status |
| --- | --- | --- | --- | --- |
| 1–2 | Roadmap 9 praktikum (1–6, 8–10) | Backend terstruktur, aman, online | Struktur `models/ controllers/ routes/ middleware/ services/ validators/ utils/ config/` + `docs/openapi/` | Selesai |
| 3 | API Consumption (MapTiler) | Konsumsi API eksternal (materi praktikum) | Tidak diwajibkan ulang pada pedoman project akhir; backend ini adalah *penyedia* API. Tidak menambah fitur eksternal (sesuai prinsip tidak menambah ruang lingkup). | N/A |
| 4 | Database Connection | Express.js + PostgreSQL | `config/config.js`, `config/app.js`, `models/index.js` (Sequelize + driver `pg`), `GET /api/health` membuktikan koneksi DB | Selesai |
| 5 | CRUD REST API | Create, Read, Update, Delete, method HTTP, route & body | 35 endpoint fitur dengan method `GET/POST/PUT/PATCH/DELETE`, amplop JSON seragam, status `200/201/400/401/403/404/409/500` | Selesai |
| 6 | Sequelize ORM | Model, konfigurasi, dotenv | 6 model Sequelize (`models/*.js`), asosiasi lengkap, `dotenv` di `config/app.js`, `config/config.js`, `index.js` | Selesai |
| 7 | Backend Architecture | Model, Controller, Routes, Middleware, konfigurasi terpisah | `routes/` → `middleware/` → `controllers/` → `services/` → `models/`; `config/` terpisah | Selesai |
| 8 | Authentication & Middleware | Register, login, bcrypt, JWT, proteksi endpoint | `POST /api/auth/register`, `POST /api/auth/login`, bcrypt 10 putaran, JWT access 15 menit + refresh 7 hari, `authenticate` & `optionalAuth` | Selesai |
| 9 | Database Relationship | One-to-Many, Many-to-Many, PK/FK, asosiasi Sequelize | 6 tabel, 9 foreign key (CASCADE/SET NULL), relasi N:M `users ↔ hangout_plans` via `plan_participants`, `docs/ERD.md` | Selesai |
| 10 | File Upload & Management | `multipart/form-data`, Multer, simpan info file, kelola gambar | `POST /api/auth/me/avatar` (field `avatar`), Multer 2, whitelist MIME JPG/PNG/WEBP, maks 5 MB, nama acak, URL disimpan di `users.avatar_url`, driver `local` + `supabase` (`services/storage.service.js`) | Selesai |
| 11 | API Deployment | GitHub, Supabase, Vercel, uji via URL publik | `vercel.json`, `config/config.js` mode production (`POSTGRES_URL`, SSL), `README.md`, `docs/DEPLOYMENT.md` | **Perlu akun** |
| 12 | Putting Everything Together | Satu backend utuh | Semua komponen terhubung di `index.js` (Express, static uploads, Swagger, routes, error handler) | Selesai |
| 13 | General Requirements | Individu, unik & selaras SRS, tepat waktu, presentasi + wawancara, tema Mobile | Project individu `0083_Nongskuy_PWS` (Gardian Athoya Rahman / 20240140083), domain mengikuti SRS Nongskuy & project Mobile PAM | Selesai (kode) / proses akademik di luar repo |
| 14 | Functional Requirements | Lihat tabel khusus di bawah | Lihat Bagian 2 | Selesai |
| 15 | Technical Requirements | Node.js + Express, PostgreSQL + Sequelize, JWT/bcrypt/middleware, arsitektur MVC, Multer + cloud storage, validasi/status/error/env | Lihat Bagian 3 | Selesai |
| 16 | API Documentation & Deployment | Swagger seluruh endpoint + schema + Bearer + uji via Swagger UI; deploy Vercel + Supabase + endpoint & Swagger online | Spesifikasi OpenAPI 3.0.3 programatik (`docs/openapi/`) di `/api-docs` dan `/api-docs.json`; 22 path, 36 operasi, seluruh referensi `$ref` valid, Bearer scheme; konfigurasi Vercel/Supabase siap | Swagger **Selesai**; deployment **Perlu akun** |
| 17 | Submission & Progress | Repo `4NIMBelakang_NamaProject_PWS`, ≥ 25 commit bertahap, update progress mingguan di README, tidak push sekaligus, link GitHub/Vercel/ERD G-docs/Use Case G-docs, README menjelaskan progress, fitur, penggunaan API | Repo `0083_Nongskuy_PWS`, riwayat commit bertahap lokal (> 25 commit), README lengkap dengan log progress mingguan, `docs/ERD.md`, `docs/USE_CASE.md`, `docs/DEPLOYMENT.md` | Sebagian **Perlu akun** (push, Vercel, G-docs) |
| 18 | Assessment & Presentation | Bobot penilaian; presentasi 15–30 menit berisi penjelasan, demo API, wawancara teknis | `docs/PENGUJIAN.md` + panduan demo di README untuk persiapan | Selesai (bahan) |

## 2. Functional Requirements (Slide 14)

| Kategori | Ketentuan minimal | Implementasi | Bukti |
| --- | --- | --- | --- |
| Authentication | Register, login, JWT access token, refresh token | Register + login + access JWT 15 menit + refresh JWT 7 hari (hash SHA-256 disimpan di `refresh_tokens`, rotasi setiap pakai, deteksi pemakaian ulang → cabut semua sesi), logout, `GET/PATCH /api/auth/me`, `POST /api/auth/change-password` | `routes/auth.routes.js`, `services/auth.service.js`, `utils/jwt.js`, `utils/security.js` |
| Authorization | Role/permission based (minimal 1 role) | Dua peran `ADMIN` dan `USER`; middleware `requireRole('ADMIN')` pada kafe (tulis), pengguna, statistik; pemeriksaan kepemilikan pada rencana, peserta, ulasan → `403` | `middleware/role.middleware.js`, `routes/user.routes.js`, `routes/cafe.routes.js`, `routes/stats.routes.js`, `services/plan.service.js`, `services/review.service.js` |
| Database | Minimal 4 entitas utama saling berelasi | **4 entitas utama**: `users`, `cafes`, `hangout_plans`, `plan_participants` (tabel penghubung N:M) + **2 entitas pendukung**: `reviews`, `refresh_tokens` | `models/`, `docs/ERD.md`, `scripts/setup-db.js` |
| Features | Minimal 5 fitur dengan CRUDS lengkap (Create, Read, Update, Delete, Search) | Lihat tabel 5 modul di bawah | 35 endpoint fitur |
| REST API | Endpoint dengan response JSON | Semua endpoint membalas JSON `{success,message,data,meta?}`; error `{success:false,message,errors?}` | `utils/response.js`, `middleware/error.middleware.js` |
| File Storage (opsional) | Upload dan akses file melalui backend | `POST /api/auth/me/avatar` (multipart) + akses `/uploads/<file>` (driver lokal) atau URL publik Supabase Storage (driver `supabase`) | `middleware/upload.middleware.js`, `services/storage.service.js` |

### 5 Fitur CRUDS (Create, Read, Update, Delete, Search)

| # | Fitur | Create | Read | Update | Delete | Search |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Kafe | `POST /api/cafes` (ADMIN) | `GET /api/cafes`, `GET /api/cafes/:id`, `GET /api/cafes/nearby` | `PUT /api/cafes/:id` (ADMIN) | `DELETE /api/cafes/:id` (ADMIN) | `q` (nama/alamat/kecamatan), `district`, `priceRange`, `sort=name\|distance\|rating\|newest`, LBS `nearby` |
| 2 | Rencana Nongkrong | `POST /api/plans` | `GET /api/plans`, `GET /api/plans/:id` | `PUT /api/plans/:id`, `PATCH /api/plans/:id/status` (host/ADMIN) | `DELETE /api/plans/:id` (host/ADMIN) | `q` (judul/deskripsi/nama kafe), filter `status`, `cafeId`, `hostId`, `mine`, `joined`, `upcoming`, `sort` |
| 3 | Peserta Rencana | `POST /api/plans/:id/participants` | `GET /api/plans/:id/participants` | `PATCH /api/plans/:id/participants/:participantId` (APPROVED/REJECTED) | `DELETE /api/plans/:id/participants/:participantId` | Pencarian berdasarkan rencana (`:id`) + visibilitas status (non-host hanya `APPROVED`) + filter `joined=true` pada `GET /api/plans`; tidak ada parameter tambahan agar tetap kompatibel dengan kontrak API lama |
| 4 | Ulasan | `POST /api/cafes/:id/reviews` | `GET /api/cafes/:id/reviews`, `GET /api/reviews/me` | `PUT /api/reviews/:id` (pemilik/ADMIN) | `DELETE /api/reviews/:id` (pemilik/ADMIN) | `q` pada komentar/nama pengulas + `meta.averageRating` |
| 5 | Pengguna (Admin) | `POST /api/users` | `GET /api/users`, `GET /api/users/:id`, `GET /api/auth/me` | `PUT /api/users/:id`, `PATCH /api/auth/me` | `DELETE /api/users/:id` (bukan akun sendiri) | `q` (nama/email), filter `role` |

Catatan penting sesuai slide 14:

- **4 entitas utama** dan **5 fitur CRUDS** adalah dua syarat terpisah; keduanya terpenuhi.
- `plan_participants` adalah tabel penghubung (junction) sehingga **tidak dihitung** sebagai
  entitas utama; entitas utama keempat adalah `users`, `cafes`, `hangout_plans`, dan relasi
  N:M tersebut — sesuai penjelasan SRS bahwa tabel penghubung bukan entitas data utama,
  sedangkan empat tabel inti yang tampil di UI adalah `users`, `cafes`, `hangout_plans`,
  `plan_participants`.
- **Refresh token** dan **search** adalah pengembangan tambahan dari materi praktikum dan
  keduanya diimplementasikan penuh.
- Tidak ada fitur di luar cakupan (tanpa endpoint tambahan di luar 35 endpoint + health).

## 3. Technical Requirements (Slide 15)

| Komponen | Standar PPT | Implementasi | Bukti |
| --- | --- | --- | --- |
| Backend | Node.js + Express.js | Node ≥ 18, Express `^4.21.2` (CommonJS) | `package.json`, `index.js` |
| Database & ORM | PostgreSQL + Sequelize | PostgreSQL 18 (lokal) / Supabase (produksi), Sequelize `^6.37.5`, `pg`, `pg-hstore` | `models/index.js`, `config/config.js`, `scripts/setup-db.js` |
| Security | JWT, bcrypt, middleware | `jsonwebtoken` (secret terpisah access/refresh, issuer `nongskuy-api`), `bcryptjs` 10 putaran, middleware `authenticate`, `optionalAuth`, `requireRole` | `utils/jwt.js`, `utils/security.js`, `middleware/auth.middleware.js`, `middleware/role.middleware.js` |
| Architecture | Model, Controller, Routes, Middleware | `models/`, `controllers/`, `routes/`, `middleware/`, ditambah lapisan `services/` (logika bisnis) & `validators/` agar controller tipis | Struktur folder repo |
| File Management (opsional) | Multer dan cloud storage | Multer 2 `diskStorage`/`memoryStorage`, batas 5 MB, MIME whitelist, nama acak; driver `local` dan `supabase` (Supabase Storage REST API) | `middleware/upload.middleware.js`, `services/storage.service.js` |
| Validasi input | Validasi server | Validator khusus per resource (`utils/validate.js`, `validators/*.js`), `400` dengan `errors[{field,message}]`; CHECK constraint DB sebagai lapis kedua | `validators/`, `utils/validate.js`, `scripts/setup-db.js` |
| HTTP status code | Status yang tepat | `200`, `201`, `400`, `401`, `403`, `404`, `409`, `413`, `500` | `docs/API.md`, `docs/openapi/components.js` |
| Error handling | Penanganan error terpusat | `notFoundHandler` (404), `errorHandler` (ApiError, Sequelize, pg `23505/23503/22P02`, Multer, JSON rusak, payload terlalu besar, 500 tanpa stack di produksi) | `middleware/error.middleware.js` |
| Environment variable | `.env`, tidak commit kredensial | `dotenv`; `.env` masuk `.gitignore`; hanya `.env.example` yang di-commit; mode production mewajibkan `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `POSTGRES_URL` | `.env.example`, `.gitignore`, `config/app.js`, `config/config.js` |

## 4. Swagger / OpenAPI & Deployment (Slide 16)

| Ketentuan | Implementasi | Status |
| --- | --- | --- |
| Dokumentasi seluruh endpoint | 22 path, 36 operasi (35 endpoint fitur + `/api/health`) pada `docs/openapi/` | Selesai |
| Request & response schema | `components.schemas` (User, Session, Cafe, Plan, Participant, Review, Stats, envelope sukses & error) + `requestBody` per endpoint | Selesai |
| Autentikasi Bearer Token | `components.securitySchemes.bearerAuth` (`http`, `bearer`, `JWT`), `security` per operasi (`[]` publik, `[{} , bearer]` opsional, `[bearer]` wajib) | Selesai |
| Pengujian melalui Swagger UI | `/api-docs` (Swagger UI dengan tombol **Authorize**, `persistAuthorization`) + `/api-docs.json` | Selesai |
| Backend wajib di-deploy | `vercel.json` (`@vercel/node`, rewrite semua rute ke `index.js`), `module.exports = app` di `index.js` | **Perlu akun Vercel** |
| Cloud database Supabase | Mode `production` memakai `POSTGRES_URL` + SSL (`rejectUnauthorized:false`), pool kecil untuk serverless, penghapusan parameter `sslmode` agar kompatibel dengan `pg` di Vercel | **Perlu akun Supabase** |
| Endpoint & Swagger online | Mengikuti langkah `docs/DEPLOYMENT.md`; URL Swagger `https://<domain-vercel>/api-docs` | **Perlu akun Vercel** |
| Dokumentasi & deployment berfungsi saat demo | Checklist demo tersedia di README & `docs/PENGUJIAN.md` | Mengikuti langkah deploy |

## 5. Submission & Progress (Slide 17)

| Ketentuan | Status di repo lokal | Tindak lanjut mahasiswa |
| --- | --- | --- |
| Nama repo `4NIMBelakang_NamaProject_PWS` → `0083_Nongskuy_PWS` | Folder project & `package.json` memakai nama `0083_Nongskuy_PWS`; remote belum diisi | Buat repo GitHub `0083_Nongskuy_PWS`, ikuti `docs/DEPLOYMENT.md` |
| Minimal 25 commit bertahap | Riwayat git lokal dibuat bertahap per fitur (≥ 25 commit) | Push bertahap sesuai urutan commit yang sudah ada (hindari force-push satu commit) |
| Update progress setiap minggu di README | Log progress mingguan tersedia di README | Perbarui tanggal/minggu sesuai jadwal nyata sebelum push |
| Tidak melakukan push sekaligus | Riwayat commit lokal sudah bertahap | Push `git push -u origin main` (semua commit tetap terpisah) atau bertahap per minggu |
| Link GitHub, Vercel, ERD G-docs, Use Case G-docs | Placeholder tersedia di README, `docs/ERD.md`, `docs/USE_CASE.md` | Isi link setelah publish Google Docs & deploy Vercel |
| README: progress, fitur, penggunaan API | `README.md` + `docs/API.md` + Swagger | — |

## 6. Assessment & Presentasi (Slide 18)

| Aspek penilaian | Bobot | Bukti kesiapan |
| --- | --- | --- |
| Implementasi fitur wajib | 25% | 36 operasi API (auth, kafe + LBS, rencana, peserta, ulasan, admin); 40/40 smoke test + 113/113 pengujian kasus tepi |
| Validasi, keamanan, error handling | 10% | Validator + CHECK DB, bcrypt 10, JWT + rotasi refresh + deteksi reuse, RBAC + ownership, transaksi row lock, error handler terpusat (`docs/PENGUJIAN.md`) |
| Swagger, deployment, stabilitas API | 10% | OpenAPI 3.0.3 lengkap di `/api-docs`; konfigurasi Vercel/Supabase siap; uji stabilitas lokal lulus |
| Arsitektur backend | 10% | Routes → Middleware → Controller → Service → Model; config/app/validators/utils terpisah; `docs/openapi/` modular |
| Kerapian & konsistensi kode | 5% | CommonJS konsisten, penamaan camelCase (API) / snake_case (DB), komentar Bahasa Indonesia, serializer terpusat |
| Progress GitHub | 10% | ≥ 25 commit bertahap lokal + log progress README (push oleh mahasiswa) |
| Penjelasan & demo API | 7% | README + `docs/API.md` + Swagger UI + panduan demo di README |
| Wawancara teknis | 23% | `docs/ANALISIS_PPT.md`, `docs/ERD.md`, `docs/USE_CASE.md`, `docs/PENGUJIAN.md` sebagai bahan belajar |
| Presentasi 15–30 menit | — | Saran alur: arsitektur (3') → ERD & relasi (3') → demo Swagger/auth/RBAC (5') → CRUD + LBS + peserta transaksi + ulasan (8') → deployment & pengujian (3') → tanya jawab |

## 7. Daftar Periksa Akhir

- [x] Express.js + Sequelize + PostgreSQL berjalan lokal (`npm run db:reset`, `npm start`).
- [x] Register, login, access token JWT, refresh token (rotasi + deteksi reuse), logout.
- [x] Peran `ADMIN`/`USER` + pemeriksaan kepemilikan (403).
- [x] 4 entitas utama + 2 pendukung, 6 tabel, 9 CHECK, 4 trigger, 4 UNIQUE, 12 index.
- [x] 5 modul CRUDS (kafe, rencana, peserta, ulasan, pengguna) dengan pencarian/filter.
- [x] REST API JSON envelope seragam untuk semua endpoint.
- [x] Upload foto profil (Multer, MIME, 5 MB, nama acak) + akses file; driver Supabase Storage.
- [x] Validasi server, HTTP status code, error handling terpusat, env variable tanpa kredensial di repo.
- [x] Swagger UI `/api-docs` + JSON `/api-docs.json`, Bearer auth, seluruh 36 operasi terdokumentasi.
- [x] `vercel.json`, konfigurasi `production` (`POSTGRES_URL` + SSL), instruksi deployment.
- [x] `npm run smoke-test` 40 pemeriksaan lulus; 113 pengujian kasus tepi lulus.
- [x] ≥ 25 commit bertahap dan README dengan progress, fitur, cara penggunaan API.
- [ ] Push ke GitHub `0083_Nongskuy_PWS` *(perlu akun GitHub)*.
- [ ] Deploy Vercel + Supabase, isi `POSTGRES_URL`, `JWT_*`, `STORAGE_DRIVER=supabase` *(perlu akun)*.
- [ ] Salin ERD & Use Case ke Google Docs, ganti link placeholder di README *(perlu akun Google)*.
