# Use Case Diagram & Skenario — Nongskuy PWS

> **Link Google Docs (untuk pengumpulan):** `https://docs.google.com/document/d/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` *(ganti dengan link Google Docs milikmu setelah menyalin dokumen ini)*

Dokumen ini memetakan aktor dan use case **Nongskuy REST API** beserta endpoint yang
mengimplementasikannya.

## 1. Aktor

| Aktor | Deskripsi |
| --- | --- |
| **Pengunjung (Guest)** | Belum login; hanya dapat mengakses endpoint publik (daftar/detail kafe, kafe terdekat, daftar rencana, daftar ulasan kafe, registrasi/login). |
| **Pengguna (User)** | Sudah login dengan peran `USER`; dapat mengelola profil, membuat & mengikuti rencana nongkrong, mengelola peserta sebagai host, dan menulis ulasan. |
| **Admin** | Peran `ADMIN`; selain kemampuan pengguna, dapat mengelola data kafe, pengguna, dan melihat dasbor statistik. Admin juga boleh mengelola rencana/ulasan milik siapa pun sebagai pengawas. |

## 2. Use Case Diagram

```mermaid
flowchart LR
    Guest(["Pengunjung"])
    User(["Pengguna (USER)"])
    Admin(["Admin (ADMIN)"])

    subgraph SYS["Sistem Nongskuy REST API"]
        direction TB
        UC01(["UC-01 Registrasi"])
        UC02(["UC-02 Login"])
        UC03(["UC-03 Refresh Token / Perpanjang Sesi"])
        UC04(["UC-04 Logout"])
        UC05(["UC-05 Lihat & Ubah Profil + Foto Profil"])
        UC06(["UC-06 Ubah Password"])
        UC07(["UC-07 Cari & Lihat Daftar Kafe"])
        UC08(["UC-08 Cari Kafe Terdekat (LBS)"])
        UC09(["UC-09 Lihat Detail Kafe"])
        UC10(["UC-10 Lihat & Cari Rencana Nongkrong"])
        UC11(["UC-11 Buat Rencana Nongkrong"])
        UC12(["UC-12 Ubah / Hapus Rencana Nongkrong"])
        UC13(["UC-13 Ubah Status Rencana"])
        UC14(["UC-14 Ajukan Bergabung ke Rencana"])
        UC15(["UC-15 Lihat Peserta Rencana"])
        UC16(["UC-16 Setujui / Tolak Peserta"])
        UC17(["UC-17 Keluarkan Peserta / Keluar Sendiri"])
        UC18(["UC-18 Lihat Ulasan Kafe"])
        UC19(["UC-19 Tulis Ulasan Kafe"])
        UC20(["UC-20 Ubah / Hapus Ulasan"])
        UC21(["UC-21 Lihat Ulasan Saya"])
        UC22(["UC-22 Kelola Data Kafe (CRUD)"])
        UC23(["UC-23 Kelola Pengguna"])
        UC24(["UC-24 Lihat Ringkasan Dasbor"])
        UC25(["UC-25 Cek Kesehatan Layanan"])
    end

    Guest --> UC01
    Guest --> UC02
    Guest --> UC07
    Guest --> UC08
    Guest --> UC09
    Guest --> UC10
    Guest --> UC18
    Guest --> UC25

    User --> UC03
    User --> UC04
    User --> UC05
    User --> UC06
    User --> UC11
    User --> UC12
    User --> UC13
    User --> UC14
    User --> UC15
    User --> UC16
    User --> UC17
    User --> UC19
    User --> UC20
    User --> UC21

    Admin --> UC22
    Admin --> UC23
    Admin --> UC24
    Admin --> UC12
    Admin --> UC13
    Admin --> UC16
    Admin --> UC17
    Admin --> UC20
```

Keterangan: panah `Guest --> UC-03/UC-04/...` tidak digambar ulang; pengguna yang sudah login
tetap dapat mengakses seluruh use case publik.

## 3. Daftar Use Case dan Endpoint

| Kode | Use Case | Aktor | Endpoint | Auth |
| --- | --- | --- | --- | --- |
| UC-01 | Registrasi | Guest | `POST /api/auth/register` | Publik |
| UC-02 | Login | Guest | `POST /api/auth/login` | Publik |
| UC-03 | Refresh token | Guest/User | `POST /api/auth/refresh` | Refresh token |
| UC-04 | Logout | User | `POST /api/auth/logout` | Publik (mencabut refresh token bila dikirim) |
| UC-05 | Lihat & ubah profil, unggah foto profil | User | `GET /api/auth/me`, `PATCH /api/auth/me`, `POST /api/auth/me/avatar` | Bearer |
| UC-06 | Ubah password | User | `POST /api/auth/change-password` | Bearer |
| UC-07 | Cari & lihat daftar kafe | Publik | `GET /api/cafes` | Publik |
| UC-08 | Cari kafe terdekat (LBS) | Publik | `GET /api/cafes/nearby` | Publik |
| UC-09 | Lihat detail kafe | Publik | `GET /api/cafes/:id` | Publik |
| UC-10 | Lihat & cari rencana nongkrong | Publik/User | `GET /api/plans`, `GET /api/plans/:id` | Opsional (Bearer) |
| UC-11 | Buat rencana nongkrong | User | `POST /api/plans` | Bearer |
| UC-12 | Ubah / hapus rencana | Host, Admin | `PUT /api/plans/:id`, `DELETE /api/plans/:id` | Bearer |
| UC-13 | Ubah status rencana | Host, Admin | `PATCH /api/plans/:id/status` | Bearer |
| UC-14 | Ajukan bergabung | User | `POST /api/plans/:id/participants` | Bearer |
| UC-15 | Lihat peserta rencana | User | `GET /api/plans/:id/participants` | Bearer |
| UC-16 | Setujui / tolak peserta | Host, Admin | `PATCH /api/plans/:id/participants/:participantId` | Bearer |
| UC-17 | Keluarkan peserta / keluar sendiri | Host, Admin, Peserta | `DELETE /api/plans/:id/participants/:participantId` | Bearer |
| UC-18 | Lihat & cari ulasan kafe | Publik | `GET /api/cafes/:id/reviews` | Opsional |
| UC-19 | Tulis ulasan kafe | User | `POST /api/cafes/:id/reviews` | Bearer |
| UC-20 | Ubah / hapus ulasan | Pemilik, Admin | `PUT /api/reviews/:id`, `DELETE /api/reviews/:id` | Bearer |
| UC-21 | Lihat ulasan saya | User | `GET /api/reviews/me` | Bearer |
| UC-22 | Kelola data kafe | Admin | `POST /api/cafes`, `PUT /api/cafes/:id`, `DELETE /api/cafes/:id` | Bearer + ADMIN |
| UC-23 | Kelola pengguna | Admin | `GET/POST /api/users`, `GET/PUT/DELETE /api/users/:id` | Bearer + ADMIN |
| UC-24 | Lihat ringkasan dasbor | Admin | `GET /api/stats/summary` | Bearer + ADMIN |
| UC-25 | Cek kesehatan layanan | Publik | `GET /api/health` | Publik |

Total: **22 path** dan **36 operasi** (35 endpoint fitur + `GET /api/health`).

## 4. Skenario Utama

### 4.1 UC-01 Registrasi (`POST /api/auth/register`)

1. Pengunjung mengirim `name`, `email`, `password` (opsional `phone`, `bio`).
2. Server memvalidasi: nama 3–100 karakter, email valid, password ≥ 8 karakter memuat huruf
   dan angka. Kesalahan → `400` dengan `errors[]` per field.
3. Email sudah terdaftar → `409 "Email sudah terdaftar. Silakan login atau gunakan email lain."`
4. Password di-hash bcrypt (10 putaran), pengguna dibuat dengan peran `USER`.
5. Server membuat sesi (access + refresh token) → `201 "Registrasi berhasil. Selamat bergabung di Nongskuy!"`.

### 4.2 UC-02 Login (`POST /api/auth/login`)

1. Pengunjung mengirim `email` & `password`.
2. Email tidak ditemukan / password salah → `401 "Email atau password salah"`.
3. Akun `is_active = false` → `403 "Akun ini sedang dinonaktifkan oleh admin"`.
4. Berhasil → `200` dengan `data.user`, `accessToken` (15 menit), `refreshToken` (7 hari),
   `expiresIn`, `refreshExpiresAt`.

### 4.3 UC-03 Refresh Token (`POST /api/auth/refresh`)

1. Klien mengirim `refreshToken`.
2. Tanda tangan/kedaluwarsa tidak valid → `401 "Refresh token tidak valid atau sudah kedaluwarsa"`.
3. Hash token tidak ditemukan di database → seluruh sesi pengguna dicabut, `401 "Refresh token tidak dikenali. Silakan login ulang."`
4. Token sudah dicabut → `401 "Refresh token sudah dicabut. Silakan login ulang."`
5. Token valid → token lama dicabut (single use), sesi baru diterbitkan (`200 "Token berhasil diperbarui"`).

### 4.4 UC-08 Kafe Terdekat (`GET /api/cafes/nearby`)

1. Pengunjung mengirim `lat`, `lng`, opsional `radiusKm` (default 25) dan `limit` (default 20, maks 50).
2. `lat`/`lng` tidak ada/tidak valid → `400 "Parameter lat dan lng wajib dikirim dengan nilai yang valid"`.
3. Server menghitung jarak Haversine di PostgreSQL, menyaring `distance_km <= radiusKm`,
   mengurutkan terdekat, dan membalas `200` dengan `meta.radiusKm` & `meta.origin`.

### 4.5 UC-11 Buat Rencana (`POST /api/plans`)

1. Pengguna login mengirim `title`, `description`, `cafeId`, `scheduledAt`, `maxParticipants`,
   `genderPreference`.
2. Validasi: judul 5–150 karakter, `maxParticipants` 2–20, `scheduledAt` tidak lebih awal dari
   60 detik lalu (khusus create), `cafeId` harus ada (`400 "Kafe yang dipilih tidak ditemukan"`).
3. Status awal `OPEN`, pembuat menjadi host → `201 "Rencana nongkrong berhasil dibuat"`.

### 4.6 UC-14 & UC-16 Bergabung dan Persetujuan Peserta

1. Pengguna lain mengirim `POST /api/plans/:id/participants` (opsional `note` ≤ 255 karakter).
   - Host sendiri → `400 "Anda adalah pembuat rencana ini"`.
   - Status rencana bukan `OPEN` → `400 "Rencana ini sudah berstatus X sehingga tidak bisa diikuti"`.
   - Masih ada pengajuan `PENDING`/`APPROVED` → `409 "Anda sudah mengajukan diri pada rencana ini"`.
   - Kuota `APPROVED` penuh → `409 "Kuota rencana ini sudah penuh"`.
   - Berhasil → `201` dengan status `PENDING`.
2. Host/Admin menyetujui lewat `PATCH /api/plans/:id/participants/:participantId` berisi
   `{ "status": "APPROVED" }` (atau `REJECTED`).
   - Bukan host/Admin → `403 "Hanya pembuat rencana yang boleh menyetujui peserta"`.
   - Kuota sudah penuh saat menyetujui → `409 "Kuota peserta sudah penuh, tidak bisa menyetujui lagi"`.
   - Jumlah `APPROVED` mencapai kuota → status rencana otomatis `FULL`; turun di bawah kuota → `OPEN`.
3. Pengguna non-host hanya melihat peserta `APPROVED`; host/Admin melihat semua pengaju.

### 4.7 UC-19 Ulasan Kafe (`POST /api/cafes/:id/reviews`)

1. Pengguna login mengirim `rating` (1–5) dan opsional `comment` (≤ 500 karakter).
2. Kafe tidak ada → `404 "Kafe tidak ditemukan"`.
3. Pengguna sudah pernah mengulas kafe ini → `409 "Anda sudah memberi ulasan untuk kafe ini. Silakan ubah ulasan lama."`.
4. Berhasil → `201 "Ulasan berhasil dikirim"`, lalu `ratingAvg` & `ratingCount` kafe dihitung
   ulang dari SQL `ROUND(AVG(rating), 2)` dan `COUNT(*)`.

### 4.8 UC-22 & UC-23 Pengelolaan oleh Admin

1. Semua endpoint `/api/cafes` (POST/PUT/DELETE), `/api/users` (semua), dan `/api/stats/summary`
   dilindungi `authenticate` + `requireRole('ADMIN')`.
2. Pengguna `USER` yang mencoba mengakses mendapat `403 "Akses ditolak. Fitur ini hanya untuk peran: ADMIN"`.
3. Admin tidak dapat menghapus akunnya sendiri → `400 "Anda tidak dapat menghapus akun sendiri"`.
4. Menonaktifkan pengguna (`PUT /api/users/:id` dengan `isActive: false`) mencabut seluruh refresh
   token pengguna tersebut.

## 5. Keterlacakan ke SRS

| Area | Use Case | Kebutuhan SRS utama |
| --- | --- | --- |
| Autentikasi & sesi | UC-01 … UC-04, UC-06 | REQ-01 … REQ-10 |
| Penemuan kafe & LBS | UC-07 … UC-09 | REQ-11 … REQ-19 |
| Rencana nongkrong | UC-10 … UC-13 | REQ-20 … REQ-30 |
| Peserta & kuota | UC-14 … UC-17 | REQ-31 … REQ-38 |
| Ulasan & rating | UC-18 … UC-21 | REQ-39 … REQ-44 |
| Administrasi kafe, pengguna, dasbor | UC-22 … UC-24 | REQ-45 … REQ-52 |
| Profil & foto profil | UC-05 | REQ-53 … REQ-55 |
| Berkas ringkasan rencana (sisi klien) | didukung data rencana pada UC-10 … UC-12 | REQ-56 … REQ-60 |
| Kualitas layanan | UC-25 | Bagian 5 SRS (keamanan, validasi, unggah berkas) |

## 6. Catatan untuk Pengumpulan

1. Salin dokumen ini ke Google Docs, ekspor diagram Mermaid (mis. melalui [mermaid.live](https://mermaid.live))
   lalu sisipkan sebagai gambar.
2. Atur berbagi menjadi *Anyone with the link — Viewer* dan ganti tautan placeholder di bagian
   atas serta di `README.md`.
