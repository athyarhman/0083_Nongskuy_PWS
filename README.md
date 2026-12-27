# 0083_Nongskuy_PWS

Backend REST API untuk sistem **Nongskuy** (Aplikasi Ajakan Nongkrong & Eksplorasi Kafe di Yogyakarta), disusun sebagai Final Project mata kuliah Pengembangan Web Service (2026).

## Identitas Mahasiswa
- **Nama:** Gardian Athoya Rahman
- **NIM:** 20240140083

## Tautan Penting
- **Link Repository GitHub:** https://github.com/athyarhman/0083_Nongskuy_PWS
- **Link Deployment Vercel:** https://0083-nongskuy-pws3.vercel.app/
- **Swagger UI Documentation:** https://0083-nongskuy-pws3.vercel.app/api-docs
- **Entity Relationship Diagram (ERD):** https://docs.google.com/document/d/1UHvGIWm6jijwvltMZYVry1W8nkIW-1jJ2_XGxuW-SeQ/edit
- **Use Case Diagram:** https://docs.google.com/document/d/1uVkS7ekV5eDNcHguN173wEp2sJ0ZemmTtsTOBfq6SEU/edit

## Teknologi yang Digunakan
- **Runtime & Framework:** Node.js & Express.js
- **Database & ORM:** PostgreSQL (Supabase Cloud) & Sequelize ORM
- **Keamanan & Autentikasi:** JWT (`accessToken` + `refreshToken` dengan rotasi & SHA-256), `bcryptjs`, Role-Based Access Control (`ADMIN`, `USER`)
- **File Upload:** Multer (`multipart/form-data` untuk foto profil, disimpan di Supabase Storage / lokal)
- **Dokumentasi API:** Swagger / OpenAPI 3.0.3 (`/api-docs`)
- **Deployment:** Vercel Serverless

## Struktur Entitas Database (6 Tabel)
- `users` — Data pengguna dan admin (`name`, `email`, `password_hash`, `phone`, `bio`, `avatar_url`, `role`, `is_active`)
- `cafes` — Data kafe di Yogyakarta beserta koordinat (`name`, `address`, `district`, `latitude`, `longitude`, `price_range`, `open_time`, `close_time`, `facilities`, `rating_avg`, `rating_count`, `created_by`)
- `hangout_plans` — Ajakan/rencana nongkrong (`title`, `description`, `host_id`, `cafe_id`, `scheduled_at`, `max_participants`, `status`, `gender_preference`)
- `plan_participants` — Pengajuan peserta pada rencana / relasi N:M (`plan_id`, `user_id`, `status`, `note`, `joined_at`)
- `reviews` — Ulasan dan rating kafe oleh pengguna (`cafe_id`, `user_id`, `plan_id`, `rating`, `comment`)
- `refresh_tokens` — Sesi refresh token JWT untuk rotasi dan pencabutan (`user_id`, `jti`, `token_hash`, `expires_at`, `revoked_at`)

## Daftar Fitur Utama (CRUDS Lengkap)
- **Autentikasi & Profil (`/api/auth`):** Register, Login, Refresh Token, Logout, Lihat/Ubah Profil, Upload Avatar, dan Ganti Password.
- **Manajemen Kafe & LBS (`/api/cafes`):** Create, Read, Update, Delete (khusus `ADMIN`), Search & Filter (`?q=&district=&priceRange=&sort=`), serta pencarian kafe terdekat berbasis Haversine (`/api/cafes/nearby`).
- **Manajemen Rencana Nongkrong (`/api/plans`):** Create, Read, Update, Update Status (`OPEN`/`FULL`/`CANCELLED`/`COMPLETED`), Delete, Search & Filter (`?q=&status=&cafeId=&hostId=&mine=&joined=&upcoming=`).
- **Manajemen Peserta Rencana (`/api/plans/:id/participants`):** Ajukan bergabung (`PENDING`), Read (non-host hanya melihat `APPROVED`), Setujui/Tolak (`APPROVED`/`REJECTED`) dengan transaksi & row lock kuota otomatis (`OPEN ↔ FULL`), dan Keluarkan/Keluar.
- **Manajemen Ulasan & Rating (`/api/cafes/:id/reviews`, `/api/reviews`):** Create, Read, Update, Delete, Search (`?q=`), dan hitung ulang otomatis `ratingAvg` & `ratingCount` kafe.
- **Manajemen Pengguna (`/api/users`):** Create, Read, Update, Delete, Search & Filter (`?q=&role=`) khusus role `ADMIN`.
- **Ringkasan Dasbor (`/api/stats/summary`):** Statistik total data, rencana per status, kafe teratas, dan rencana terbaru khusus role `ADMIN`.

## Cara Menjalankan di Lokal
1. Salin file `.env.example` menjadi `.env` dan isi kredensial PostgreSQL lokal.
2. Pasang dependensi:
   ```bash
   npm install
   ```
3. Setup skema database dan isi data demo:
   ```bash
   npm run db:reset
   ```
4. Jalankan server:
   ```bash
   npm run dev
   ```
5. Buka dokumentasi interaktif di `http://localhost:3000/api-docs`.

## Log Progres Mingguan
- **Minggu 1:** Analisis kebutuhan (PPT & SRS), perancangan database (6 tabel & relasi), inisialisasi proyek Express.js + Sequelize, model, validator, middleware (JWT, RBAC, Multer, error handler), service, dan controller.
- **Minggu 2:** Pembuatan routes API, integrasi OpenAPI 3.0.3 / Swagger UI (`/api-docs`), skrip `db:setup`, `db:seed`, `smoke-test`, serta dokumentasi ERD, Use Case, dan Analisis PPT.
- **Minggu 3:** Penyusunan dokumentasi API, panduan deployment, dan pengujian menyeluruh (40 smoke test, 113 kasus tepi, serta uji konkurensi kuota).
- **Minggu 4:** Push bertahap ke GitHub (≥ 25 commit), setup Supabase (PostgreSQL & Storage), deployment ke Vercel + perbaikan Swagger UI online, pembuatan Google Docs ERD & Use Case, serta finalisasi README.
