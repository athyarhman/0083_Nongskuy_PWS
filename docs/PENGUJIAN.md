# Laporan Pengujian — Nongskuy REST API

Dokumen ini merangkum hasil verifikasi backend `0083_Nongskuy_PWS` terhadap
kebutuhan SRS Nongskuy, pedoman Final Project Web Service, dan kontrak API
aplikasi Android.

## 1. Ringkasan Hasil

| Pengujian | Alat / Cara | Hasil |
| --- | --- | --- |
| Pembuatan & verifikasi skema database | `npm run db:setup` | **Lulus** — 6 tabel, 12 index bernama, 9 CHECK, 4 trigger, 10 kolom timestamp `DEFAULT NOW()`, 4 UNIQUE bisnis |
| Seed data demo | `npm run db:seed` | **Lulus** — 6 pengguna, 12 kafe, 10 rencana, 15 peserta, 20 ulasan |
| Smoke test API | `npm run smoke-test` | **Lulus — 40/40 pemeriksaan** |
| Pengujian kasus tepi (edge case) | Skrip ad-hoc 113 pemeriksaan | **Lulus — 113/113 pemeriksaan** |
| Uji konkurensi kuota peserta | Dua `PATCH` persetujuan bersamaan | **Lulus** — satu `200`, satu `409`, `approvedCount = 2`, status `FULL` |
| Spesifikasi OpenAPI / Swagger | Pemeriksaan `docs/openapi` + HTTP `/api-docs` & `/api-docs.json` | **Lulus** — 22 path, 36 operasi, 53 schema, 263 referensi `$ref` valid (0 gagal), 1 security scheme `bearerAuth` |

Lingkungan pengujian lokal:

| Komponen | Versi / Keterangan |
| --- | --- |
| Sistem operasi | Windows |
| Node.js | v24.22.2 (syarat minimal di `package.json`: ≥ 18) |
| npm | 11.13.0 |
| PostgreSQL | 18 (lokal, database `nongskuy`) |
| Express | 4.21.2 |
| Sequelize | 6.37.5 |
| Git | 2.55.0 |
| Tanggal eksekusi | 28 Desember 2026 |

## 2. Smoke Test (`npm run smoke-test`) — 40/40 Lulus

Skrip `scripts/smoke-test.js` memanggil server yang sedang berjalan (default
`http://127.0.0.1:3000/api`, dapat diarahkan ke Vercel lewat `SMOKE_BASE_URL`),
menjalankan alur API secara berurutan, lalu membersihkan data uji yang dibuat.

| Bagian | Jumlah | Pemeriksaan utama | Hasil |
| --- | --- | --- | --- |
| [1] Kesehatan server | 1 | `GET /health` → `200`, `data.database = connected` | 1/1 |
| [2] Autentikasi | 8 | Login pengguna & admin, umur access token ≤ 900 detik, rotasi refresh token, refresh token lama ditolak `401`, `GET /auth/me`, endpoint terproteksi tanpa token `401`, USER ditolak dari `/users` `403` | 8/8 |
| [3] Kafe (CRUDS + LBS) | 5 | `/cafes/nearby` terurut jarak naik, pencarian `?q=kopi`, `POST /cafes` (admin) `201`, `PUT /cafes/:id` `200` | 5/5 |
| [4] Rencana nongkrong | 5 | `GET /plans` + `meta` paginasi, `POST /plans` `201`, `isHost = true`, `PUT /plans/:id` | 5/5 |
| [5] Peserta | 6 | Ajukan bergabung `201` status `PENDING`, pengajuan ganda `409`, host tidak bisa bergabung `400`, persetujuan `PATCH` → `APPROVED`, `GET /plans/:id/participants` | 6/6 |
| [6] Ulasan | 4 | `POST /cafes/:id/reviews` `201`, ulasan ganda `409`, `PUT /reviews/:id`, `GET /reviews/me` | 4/4 |
| [7] Admin | 4 | `GET /stats/summary`, `GET /users`, `POST /users` `201`, `PUT /users/:id` | 4/4 |
| [8] Pembersihan & validasi | 7 | `DELETE` peserta, ulasan, rencana, kafe, pengguna; validasi server `400`; `errors[]` per field tersedia | 7/7 |
| **Total** | **40** | | **40/40 Lulus** |

Ringkasan keluaran:

```text
Total: 40 pengujian | Lulus: 40 | Gagal: 0
```

## 3. Pengujian Kasus Tepi — 113/113 Lulus

Di luar smoke test, dilakukan pengujian tambahan ad-hoc (skrip terpisah di luar
repositori) untuk memastikan aturan SRS dan kontrak API lama terpenuhi pada
kondisi tidak normal. Seluruh **113 pemeriksaan lulus**:

| Area | Kasus yang diuji | Hasil |
| --- | --- | --- |
| Swagger & error umum | `/api-docs` & `/api-docs.json` `200` (OpenAPI 3.0.3, 22 path, `bearerAuth`), halaman akar `200`, rute tak dikenal `404 "Endpoint METHOD URL tidak ditemukan"`, JSON rusak `400`, id bukan angka `400 "Format identifier tidak valid."`, resource tidak ada `404` (kafe, rencana, pengguna, ulasan) | Lulus |
| Registrasi & login | Validasi nama/email/password `400`, email ganda `409`, registrasi `201` + pesan sambutan, login benar/salah (`401`), alur register → login | Lulus |
| Refresh token & sesi | Rotasi token, pemakaian ulang token yang sudah dicabut `401 "Refresh token sudah dicabut..."` **tanpa** mencabut sesi lain, refresh token bertanda tangan sah tetapi tidak dikenal → seluruh sesi dicabut + `401`, refresh token tidak valid `401`, logout mencabut refresh token, ganti password mencabut refresh token dan login lama gagal | Lulus |
| Profil & avatar | `PATCH /auth/me` kosong `400 "Tidak ada data yang diubah"`, update sukses, unggah avatar tanpa token `401`, tanpa file `400`, MIME salah `400 "Format file harus JPG, PNG, atau WEBP"`, ukuran > 5 MB `400 "Ukuran file melebihi batas 5 MB"`, unggah PNG sukses dengan nama acak, berkas dapat diakses di `/uploads/<nama>` dengan byte yang benar | Lulus |
| Ganti password | Password baru lemah `400`, password saat ini salah `400`, sukses `200`, refresh token lama tidak berlaku, login dengan password lama gagal, login password baru berhasil | Lulus |
| RBAC & pengguna admin | USER ditolak `403` pada `/api/users` & `/api/stats/summary`; admin tidak dapat menghapus akun sendiri `400`; admin membuat pengguna dengan password lemah `400`, email ganda `409`; `GET /users?q=&role=` & detail menyertakan `isActive`; `PUT /users/:id` kosong `400`; menonaktifkan akun (`isActive=false`) mencabut refresh token dan login berikutnya `403 "Akun ini sedang dinonaktifkan oleh admin"` | Lulus |
| Kafe & LBS | USER ditolak `403` pada create/update/delete kafe; validasi kafe `400 "Data kafe belum valid"`; `PUT` kosong `400`; `/cafes/nearby` tanpa koordinat valid `400`; kafe tidak ditemukan `404` | Lulus |
| Rencana nongkrong | `scheduledAt` di masa lalu `400` saat create, field tidak valid `400`, kafe tidak ada `400 "Kafe yang dipilih tidak ditemukan"`; rencana baru berstatus `OPEN` dan `isHost=true`; host tidak bisa bergabung ke rencananya sendiri `400`; pengajuan ganda `409`; filter status tidak valid `400`; filter `mine`/`joined`; `distanceKm` bertipe angka; `PUT` kosong `400`; non-host ditolak `403` pada `PUT`, `DELETE`, `PATCH status`; rencana `COMPLETED` menolak pengajuan, lalu dapat dibuka kembali menjadi `OPEN` | Lulus |
| Peserta & kuota | Host melihat semua pengaju (`PENDING` di urutan pertama, `meta.canManage=true`); non-host hanya melihat peserta `APPROVED` (`meta.canManage=false`); non-host tidak boleh menyetujui `403`; status peserta tidak valid `400`; peserta bukan milik rencana `404`; persetujuan ke-1 mempertahankan `OPEN`, ke-2 mengubah ke `FULL`; persetujuan melebihi kuota `409`; bergabung ke rencana `FULL` `400`; non-host tidak boleh mengeluarkan peserta `403`; host mengeluarkan peserta → status `OPEN`; peserta keluar sendiri `200` | Lulus |
| Ulasan & rating | Validasi ulasan `400 "Data ulasan belum valid"`; kafe tidak ada `404`; buat ulasan `201` menaikkan `ratingCount`; `ratingAvg` sama dengan rata-rata data; non-pemilik ditolak `403` saat ubah/hapus; pemilik mengubah ulasan → rating dihitung ulang; pemilik menghapus ulasan → `ratingCount`/`ratingAvg` kembali ke nilai sebelumnya; pencarian ulasan `q`; `GET /reviews/me` | Lulus |
| Statistik & pembersihan | Struktur `GET /stats/summary` (`summary`, `plansByStatus`, `topCafes`, `recentPlans`), data uji terhapus kembali | Lulus |

## 4. Uji Konkurensi Kuota Peserta (Row Lock)

Tujuan: memastikan `SELECT ... FOR UPDATE` di dalam transaksi mencegah dua
persetujuan bersamaan melampaui `max_participants` (REQ kuota peserta).

| Langkah | Hasil |
| --- | --- |
| Host (`gardian@nongskuy.id`) membuat rencana dengan `maxParticipants = 2` | `201` |
| Tiga pengguna lain (`sinta`, `bagas`, `nabila`) mengajukan bergabung | Ketiganya `PENDING` |
| Host menyetujui pengaju pertama | `200`, status `APPROVED` |
| Dua `PATCH` persetujuan untuk pengaju kedua & ketiga dikirim **bersamaan** (`Promise.all`) | Satu `200 "Peserta berhasil disetujui"`, satu `409 "Kuota peserta sudah penuh, tidak bisa menyetujui lagi"` |
| Verifikasi daftar peserta & detail rencana | `approvedCount = 2`, status rencana `FULL` |
| Hapus rencana uji | `200` |

Kesimpulan: permintaan yang kalah memperoleh `409` dan tidak ada data peserta
`APPROVED` yang melebihi kuota.

## 5. Verifikasi Skema Database

Dijalankan setelah `npm run db:setup` (lihat `scripts/setup-db.js`):

```text
tables=6
checks=9
triggers=4
fks=9
named_indexes=12
unique_indexes=10   (6 primary key + 4 unique bisnis)
users=6 cafes=12 plans=10 participants=15 reviews=20
```

Foreign key yang terpasang (dari `pg_constraint`):

| Tabel | Kolom | Referensi | ON DELETE |
| --- | --- | --- | --- |
| `cafes` | `created_by` | `users(id)` | `SET NULL` |
| `hangout_plans` | `cafe_id` | `cafes(id)` | `CASCADE` |
| `hangout_plans` | `host_id` | `users(id)` | `CASCADE` |
| `plan_participants` | `plan_id` | `hangout_plans(id)` | `CASCADE` |
| `plan_participants` | `user_id` | `users(id)` | `CASCADE` |
| `refresh_tokens` | `user_id` | `users(id)` | `CASCADE` |
| `reviews` | `cafe_id` | `cafes(id)` | `CASCADE` |
| `reviews` | `plan_id` | `hangout_plans(id)` | `SET NULL` |
| `reviews` | `user_id` | `users(id)` | `CASCADE` |

Constraint unik bisnis: `users_email_key (email)`,
`refresh_tokens_token_hash_key (token_hash)`,
`plan_participants_plan_id_user_id_key (plan_id, user_id)`,
`reviews_cafe_id_user_id_key (cafe_id, user_id)`. Rincian 12 index, 9 CHECK,
dan 4 trigger `updated_at` ada di [`docs/ERD.md`](ERD.md).

## 6. Verifikasi Keamanan

| Mekanisme | Implementasi | Bukti pengujian |
| --- | --- | --- |
| Hash password | `bcryptjs`, 10 salt rounds (`utils/security.js`) | Password tidak pernah dikembalikan di respons; login lama gagal setelah ganti password |
| Access token JWT | HS256, umur 15 menit, issuer `nongskuy-api`, klaim `sub`/`role`/`name` | `expiresIn ≤ 900`; tanpa token `401`; token kedaluwarsa/tidak valid `401` |
| Refresh token | JWT umur 7 hari, secret berbeda, disimpan sebagai hash SHA-256, rotasi sekali pakai | Rotasi sukses; token lama `401`; token tak dikenal → cabut semua sesi; logout/ganti password/nonaktifkan akun mencabut token |
| Otorisasi peran | `authenticate` + `requireRole('ADMIN')` | USER `403` pada `/users`, `/stats/summary`, tulis kafe |
| Otorisasi kepemilikan | Host/ADMIN pada rencana & peserta; pemilik/ADMIN pada ulasan | Non-host & non-pemilik `403` |
| Akun nonaktif | `is_active=false` ditolak saat login & saat autentikasi | Login `403` dengan pesan SRS; refresh token dicabut |
| Validasi input | Validator per resource + CHECK database | `400` dengan `errors[{ field, message }]`, mis. password lemah, `maxParticipants` di luar 2–20, rating di luar 1–5 |
| Injeksi SQL | Query builder Sequelize + binding parameter; hanya koordinat tervalidasi numerik & ekspresi tetap untuk Haversine | Pencarian `q` dan id tidak valid ditolak/di-escape oleh Sequelize |
| Upload berkas | Whitelist MIME JPG/PNG/WEBP, batas 5 MB, nama acak, ekstensi dari MIME, bukan nama asli | File salah format & > 5 MB `400`; nama file acak; path traversal tidak mungkin |
| Error handling terpusat | `middleware/error.middleware.js` | `ApiError`, `SequelizeValidationError`, `23505`/`23503`/`22P02`, `MulterError`, JSON rusak, payload > 2 MB, 500 tanpa stack di produksi |
| Rahasia lingkungan | `.env` di-`.gitignore`; hanya `.env.example` yang di-commit; mode production mewajibkan secret | `git status` bersih; riwayat git tidak memuat `.env` |

## 7. Verifikasi OpenAPI / Swagger

| Pemeriksaan | Hasil |
| --- | --- |
| Versi OpenAPI | `3.0.3` |
| Jumlah path | 22 |
| Jumlah operasi | 36 (35 endpoint fitur + `GET /api/health`) |
| Schema komponen | 53 (`components.schemas`) |
| Security scheme | 1: `bearerAuth` (`http`, `bearer`, `JWT`) |
| Security per operasi | 8 publik (`security: []`), 25 wajib Bearer, 3 opsional (`[{}, { bearerAuth: [] }]`: daftar/detail rencana & daftar ulasan kafe) |
| Referensi `$ref` | 263 referensi, 0 tidak ditemukan |
| Kelengkapan operasi | Semua operasi memiliki `tags`, `summary`, dan `responses` (status code + schema) |
| Akses lokal | `GET /api-docs` → `200` (Swagger UI), `GET /api-docs.json` → `200` JSON |
| Alur otorisasi Swagger | Login (`POST /api/auth/login`) → `accessToken` dipakai sebagai `Authorization: Bearer` pada endpoint berikon gembok (skema `bearerAuth`); tanpa token `401`; token USER pada endpoint admin `403` |

## 8. Cara Mengulang Pengujian Lokal

```powershell
cd "C:\Users\FSOS\Documents\Default Project\0083_Nongskuy_PWS"

# 1) Pastikan PostgreSQL lokal berjalan dan .env sudah diisi (contoh di .env.example)
npm install

# 2) Bangun ulang skema + isi data seed (menghapus data lama di DB lokal)
npm run db:reset

# 3) Jalankan server di terminal terpisah
npm start

# 4) Di terminal lain, jalankan smoke test 40 pemeriksaan
npm run smoke-test
```

Untuk menguji server online (Vercel):

```powershell
$env:SMOKE_BASE_URL = "https://<domain-vercel>/api"
npm run smoke-test
Remove-Item Env:SMOKE_BASE_URL
```

## 9. Catatan dan Batasan

- Pengujian di atas dijalankan terhadap server lokal (`127.0.0.1:3000`) dan
  database PostgreSQL lokal. Pengujian terhadap URL Vercel + Supabase perlu
  dilakukan setelah akun mahasiswa dipakai untuk deploy (lihat
  [`docs/DEPLOYMENT.md`](DEPLOYMENT.md)).
- Skrip 113 kasus tepi dan uji konkurensi bersifat ad-hoc untuk verifikasi
  pengembangan; skrip resmi yang disertakan di repositori adalah
  `scripts/smoke-test.js` (`npm run smoke-test`, 40 pemeriksaan).
- Pengujian ini adalah pengujian API backend (integration/black-box). Pengujian
  instrumentasi UI Android dan pengujian beban (load test) berada di luar
  lingkup repositori backend ini.
