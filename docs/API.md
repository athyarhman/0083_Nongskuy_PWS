# Dokumentasi Penggunaan API — Nongskuy REST API

Dokumentasi ini menjelaskan cara memakai seluruh endpoint **Nongskuy REST API** (36 operasi:
35 endpoint fitur + health check). Dokumentasi interaktif lengkap (parameter, body, schema
respons, status code, Bearer Token) tersedia di **Swagger UI**:

- Lokal: <http://localhost:3000/api-docs> (JSON mentah: `/api-docs.json`)
- Online: `https://<domain-vercel-kamu>/api-docs` *(isi setelah deployment)*

## 1. Informasi Umum

| Item | Nilai |
| --- | --- |
| Base URL lokal | `http://localhost:3000/api` |
| Base URL emulator Android | `http://10.0.2.2:3000/api` |
| Base URL produksi | `https://<domain-vercel-kamu>/api` |
| Format data | JSON (`Content-Type: application/json`), kecuali unggah avatar `multipart/form-data` |
| Autentikasi | `Authorization: Bearer <accessToken>` |
| Zona waktu | ISO-8601 UTC (`2026-02-01T10:00:00.000Z`) |

### 1.1 Amplop respons sukses

```json
{
  "success": true,
  "message": "Pesan untuk pengguna",
  "data": {},
  "meta": {}
}
```

- `meta` hanya ada pada endpoint berpaginasi (`page`, `limit`, `total`, `totalPages`,
  `hasNext`, `hasPrev`), pada daftar peserta (`canManage`), daftar ulasan kafe
  (`averageRating`), dan kafe terdekat (`radiusKm`, `origin`).
- Pembuatan data → `201`, operasi baca/ubah → `200`.
- Penghapusan → `200` dengan `data: null` (kontrak aplikasi Android).

### 1.2 Amplop respons error

```json
{
  "success": false,
  "message": "Data kafe belum valid",
  "errors": [
    { "field": "priceRange", "message": "Rentang harga harus MURAH, SEDANG, atau MAHAL" }
  ]
}
```

`errors` hanya ada bila kesalahan dapat diatribusikan ke field tertentu (validasi, unik,
JSON rusak, dsb). Pada mode development, error `5xx` juga menyertakan `stack`.

### 1.3 Konvensi query

| Parameter | Default | Batas | Keterangan |
| --- | --- | --- | --- |
| `page` | `1` | `1–10000` | Nilai tidak valid/kosong kembali ke default; di luar batas dijepit. |
| `limit` | `10` (kafe, rencana, pengguna) / `20` (ulasan, nearby) | `1–100` (nearby `1–50`) | Sama seperti `page`. Daftar peserta tidak berpaginasi. |
| `lat`, `lng` | — | `-90..90`, `-180..180` | Harus dikirim berpasangan; bila tidak valid diabaikan (kecuali `/cafes/nearby` → `400`). |
| boolean | `false` | — | `true`/`1` dianggap benar. |

## 2. Autentikasi & Otorisasi

### 2.1 Token

| Token | Bentuk | Umur | Disimpan di server | Dipakai pada |
| --- | --- | --- | --- | --- |
| Access token | JWT HS256 (`sub`, `role`, `name`, issuer `nongskuy-api`) | 15 menit (`JWT_ACCESS_EXPIRES`) | Tidak | Header `Authorization: Bearer <token>` |
| Refresh token | JWT HS256 (`sub`, `jti`, `type: "refresh"`, issuer `nongskuy-api`, secret berbeda) | 7 hari (`JWT_REFRESH_DAYS`) | **Hash SHA-256** di tabel `refresh_tokens` | Body `POST /api/auth/refresh` dan `POST /api/auth/logout` |

Objek sesi (dikembalikan `register`, `login`, `refresh`):

```json
{
  "user": {
    "id": 2,
    "name": "Gardian Athoya Rahman",
    "email": "gardian@nongskuy.id",
    "phone": "081200000002",
    "bio": "Mahasiswa UAD, suka kopi dan ngobrol sampai malam.",
    "avatarUrl": null,
    "role": "USER",
    "createdAt": "2026-12-28T01:00:00.000Z"
  },
  "tokenType": "Bearer",
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 900,
  "refreshExpiresAt": "2027-01-04T01:00:00.000Z"
}
```

### 2.2 Alur refresh token (rotasi)

1. Klien menyimpan `accessToken`, `refreshToken`, dan `refreshExpiresAt`.
2. Saat access token kedaluwarsa (`401`), panggil `POST /api/auth/refresh` dengan refresh token.
3. Server memverifikasi tanda tangan JWT **dan** mencari `SHA-256(refreshToken)` di
   `refresh_tokens`; token lama dicabut (`revoked_at`) lalu sesi baru diterbitkan
   (**single use**).
4. Memakai ulang refresh token yang sudah dirotasi → `401 "Refresh token sudah dicabut. Silakan login ulang."`
5. Refresh token bertanda tangan sah tetapi **tidak dikenal** database (indikasi pencurian/
   pemakaian ulang) → server **mencabut seluruh sesi pengguna**, `401 "Refresh token tidak dikenali. Silakan login ulang."`
6. Logout mencabut satu refresh token; ganti password, penonaktifan akun oleh admin, dan
   deteksi pemakaian ulang mencabut **semua** refresh token pengguna.

> **Penting:** access token bersifat stateless (tidak dicek ke database saat verifikasi).
> Setelah ganti password/logout, access token lama tetap berlaku sampai kedaluwarsa (maks.
> 15 menit); refresh token langsung tidak berlaku.

### 2.3 Header Authorization dan pesan `401`/`403`

| Kondisi | Status | Pesan |
| --- | --- | --- |
| Header tidak ada / bukan `Bearer` | `401` | `Header Authorization tidak ditemukan` |
| Access token tidak valid/kedaluwarsa | `401` | `Access token tidak valid atau sudah kedaluwarsa` |
| Pengguna pemilik token sudah dihapus | `401` | `Akun pemilik token sudah tidak tersedia` |
| Akun dinonaktifkan admin | `403` | `Akun ini sedang dinonaktifkan oleh admin` |
| Peran tidak diizinkan | `403` | `Akses ditolak. Fitur ini hanya untuk peran: ADMIN` |
| Bukan pemilik data | `403` | lihat pesan spesifik tiap endpoint |

Endpoint dengan autentikasi **opsional** (`GET /api/plans`, `GET /api/plans/:id`,
`GET /api/cafes/:id/reviews`): tanpa header tetap boleh; bila header `Bearer` dikirim tetapi
token tidak valid → `401`.

### 2.4 Matriks akses endpoint

| Akses | Endpoint |
| --- | --- |
| Publik | `GET /api/health`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/cafes`, `GET /api/cafes/nearby`, `GET /api/cafes/:id` |
| Opsional (Bearer; tetap boleh tanpa token) | `GET /api/plans`, `GET /api/plans/:id`, `GET /api/cafes/:id/reviews` |
| Wajib login | `GET/PATCH /api/auth/me`, `POST /api/auth/me/avatar`, `POST /api/auth/change-password`, `POST/PUT/DELETE /api/plans*`, seluruh endpoint peserta, `POST /api/cafes/:id/reviews`, `GET /api/reviews/me`, `PUT/DELETE /api/reviews/:id` |
| Wajib login + `ADMIN` | `POST/PUT/DELETE /api/cafes`, seluruh `/api/users*`, `GET /api/stats/summary` |
| Wajib login + host rencana atau `ADMIN` | `PUT/DELETE /api/plans/:id`, `PATCH /api/plans/:id/status`, `PATCH /api/plans/:id/participants/:participantId` |
| Wajib login + pemilik data (atau `ADMIN`) | `PUT/DELETE /api/reviews/:id`; `DELETE /api/plans/:id/participants/:participantId` (peserta sendiri, host, atau `ADMIN`) |

## 3. Daftar Endpoint (36 Operasi)

| # | Method | Path | Akses | Ringkasan |
| --- | --- | --- | --- | --- |
| 1 | GET | `/api/health` | Publik | Status server & koneksi database |
| 2 | POST | `/api/auth/register` | Publik | Registrasi pengguna baru + sesi |
| 3 | POST | `/api/auth/login` | Publik | Login + sesi |
| 4 | POST | `/api/auth/refresh` | Refresh token | Rotasi refresh token |
| 5 | POST | `/api/auth/logout` | Publik | Cabut refresh token |
| 6 | GET | `/api/auth/me` | Bearer | Profil pengguna saat ini |
| 7 | PATCH | `/api/auth/me` | Bearer | Ubah nama/telepon/bio |
| 8 | POST | `/api/auth/me/avatar` | Bearer | Unggah foto profil (multipart) |
| 9 | POST | `/api/auth/change-password` | Bearer | Ganti password + cabut semua sesi |
| 10 | GET | `/api/cafes` | Publik | Daftar kafe: cari, filter, urut, paginasi |
| 11 | GET | `/api/cafes/nearby` | Publik | Kafe dalam radius (LBS Haversine) |
| 12 | GET | `/api/cafes/:id` | Publik | Detail kafe |
| 13 | POST | `/api/cafes` | ADMIN | Tambah kafe |
| 14 | PUT | `/api/cafes/:id` | ADMIN | Ubah kafe (parsial) |
| 15 | DELETE | `/api/cafes/:id` | ADMIN | Hapus kafe |
| 16 | GET | `/api/cafes/:id/reviews` | Opsional | Daftar & cari ulasan kafe |
| 17 | POST | `/api/cafes/:id/reviews` | Bearer | Tulis ulasan kafe |
| 18 | GET | `/api/plans` | Opsional | Daftar rencana: cari, filter, urut, paginasi |
| 19 | POST | `/api/plans` | Bearer | Buat rencana nongkrong |
| 20 | GET | `/api/plans/:id` | Opsional | Detail rencana |
| 21 | PUT | `/api/plans/:id` | Host/ADMIN | Ubah rencana (parsial) |
| 22 | DELETE | `/api/plans/:id` | Host/ADMIN | Hapus rencana |
| 23 | PATCH | `/api/plans/:id/status` | Host/ADMIN | Ubah status rencana |
| 24 | GET | `/api/plans/:id/participants` | Bearer | Daftar peserta rencana |
| 25 | POST | `/api/plans/:id/participants` | Bearer | Ajukan bergabung |
| 26 | PATCH | `/api/plans/:id/participants/:participantId` | Host/ADMIN | Setujui / tolak peserta |
| 27 | DELETE | `/api/plans/:id/participants/:participantId` | Peserta/Host/ADMIN | Keluarkan peserta / keluar sendiri |
| 28 | GET | `/api/reviews/me` | Bearer | Daftar ulasan milik sendiri |
| 29 | PUT | `/api/reviews/:id` | Pemilik/ADMIN | Ubah ulasan |
| 30 | DELETE | `/api/reviews/:id` | Pemilik/ADMIN | Hapus ulasan |
| 31 | GET | `/api/users` | ADMIN | Daftar pengguna: cari, filter peran |
| 32 | POST | `/api/users` | ADMIN | Buat akun pengguna |
| 33 | GET | `/api/users/:id` | ADMIN | Detail pengguna |
| 34 | PUT | `/api/users/:id` | ADMIN | Ubah pengguna |
| 35 | DELETE | `/api/users/:id` | ADMIN | Hapus pengguna |
| 36 | GET | `/api/stats/summary` | ADMIN | Ringkasan dasbor admin |

---

## 4. Health

### `GET /api/health`

Menjalankan `SELECT NOW()` ke PostgreSQL. Respons `200`:

```json
{
  "success": true,
  "message": "Server sehat",
  "data": { "status": "up", "database": "connected", "time": "2026-12-28T02:00:00.000Z" }
}
```

Bila database tidak dapat dihubungi → `500`.

---

## 5. Autentikasi (`/api/auth`)

### 5.1 `POST /api/auth/register`

| Field | Tipe | Wajib | Aturan |
| --- | --- | --- | --- |
| `name` | string | ya | 3–100 karakter |
| `email` | string | ya | Format email valid, diubah huruf kecil, unik |
| `password` | string | ya | ≥ 8 karakter, memuat huruf **dan** angka |
| `phone` | string | tidak | Maks. 25 karakter |
| `bio` | string | tidak | Maks. 500 karakter |

- **201**: `Registrasi berhasil. Selamat bergabung di Nongskuy!` — `data` = objek sesi, peran `USER`.
- **400**: `Data yang dikirim belum lengkap atau tidak valid` + `errors[]` (mis. `{"field":"password","message":"Password harus memuat huruf dan angka"}`).
- **409**: `Email sudah terdaftar. Silakan login atau gunakan email lain.`

### 5.2 `POST /api/auth/login`

Body: `email`, `password`.

- **200**: `Login berhasil` — `data` = objek sesi.
- **400**: validasi field kosong/format email.
- **401**: `Email atau password salah`.
- **403**: `Akun ini sedang dinonaktifkan oleh admin` (akun `isActive=false`).

### 5.3 `POST /api/auth/refresh`

Body: `refreshToken`.

- **200**: `Token berhasil diperbarui` — `data` = objek sesi baru (refresh token lama dicabut).
- **400**: `Refresh token wajib diisi`.
- **401**:
  - `Refresh token tidak valid atau sudah kedaluwarsa` (tanda tangan/umur tidak valid),
  - `Refresh token tidak dikenali. Silakan login ulang.` (valid bertanda tangan tapi tidak ada di DB → semua sesi dicabut),
  - `Refresh token sudah dicabut. Silakan login ulang.` (sudah dipakai/dirotasi/logout),
  - `Refresh token sudah kedaluwarsa. Silakan login ulang.`,
  - `Akun sudah tidak aktif` (akun dinonaktifkan/dihapus).

### 5.4 `POST /api/auth/logout`

Body: `{ "refreshToken": "..." }` (opsional; jika dikirim, token tersebut dicabut). Selalu
`200 "Logout berhasil"` dengan `data: null`.

### 5.5 `GET /api/auth/me`

Bearer. **200** `Profil berhasil dimuat` — `data` = objek pengguna (tanpa `isActive`).

### 5.6 `PATCH /api/auth/me`

Bearer. Field opsional: `name` (3–100), `phone` (maks. 25; string kosong/null menghapus),
`bio` (maks. 500; string kosong/null menghapus). Field tak dikenal diabaikan.

- **200**: `Profil berhasil diperbarui` — `data` = pengguna terbaru.
- **400**: validasi field, atau `Tidak ada data yang diubah` bila tidak ada field yang diubah.

### 5.7 `POST /api/auth/me/avatar`

Bearer. `Content-Type: multipart/form-data`, field file bernama **`avatar`**.

- MIME diizinkan: `image/jpeg`, `image/png`, `image/webp`.
- Ukuran maks. **5 MB**.
- Nama file dibuat acak (`<timestamp>-<12 hex><ext>`), nama asli tidak dipakai.
- Driver `local`: file disimpan di `uploads/` dan URL `.../uploads/<nama>`.
  Driver `supabase`: file diunggah ke Supabase Storage dan URL publik Supabase dikembalikan.

Respons **200** `Foto profil berhasil diperbarui`, `data.avatarUrl` = URL publik. Error:

- **400** `File foto tidak ditemukan. Kirim file pada field "avatar".`
- **400** `Format file harus JPG, PNG, atau WEBP`
- **400** `Ukuran file melebihi batas 5 MB`

### 5.8 `POST /api/auth/change-password`

Bearer. Body: `currentPassword`, `newPassword` (≥ 8 karakter, huruf + angka).

- **200**: `Password berhasil diubah. Silakan login kembali.` — seluruh refresh token dicabut.
- **400**: `Password saat ini tidak sesuai`, atau validasi password baru.
- **401**: token tidak valid.

---

## 6. Kafe (`/api/cafes`)

Objek kafe pada respons:

```json
{
  "id": 3,
  "name": "Moka Coffee & Eatery",
  "address": "Jl. Jend. Sudirman No. 42, Cokrodiningratan, Jetis, Yogyakarta",
  "district": "Kota Yogyakarta",
  "latitude": -7.7874,
  "longitude": 110.3712,
  "priceRange": "SEDANG",
  "openTime": "08:00",
  "closeTime": "22:00",
  "facilities": ["WiFi", "AC", "Mushola", "Parkir"],
  "description": "Kafe dua lantai dengan area kerja yang nyaman...",
  "photoUrl": "https://images.unsplash.com/...",
  "ratingAvg": 4.5,
  "ratingCount": 2,
  "distanceKm": 0.65,
  "createdBy": 1,
  "createdAt": "2026-12-28T01:00:00.000Z",
  "updatedAt": "2026-12-28T01:00:00.000Z"
}
```

`distanceKm` bernilai `null` bila `lat`/`lng` tidak dikirim.

### 6.1 `GET /api/cafes`

Query: `page`, `limit`, `q`, `district`, `priceRange` (`MURAH|SEDANG|MAHAL`), `sort`
(`name` default, `distance`, `rating`, `newest`), `lat`, `lng`.

- `q` mencari pada `name`, `address`, `district` (case-insensitive).
- `sort=distance` membutuhkan `lat` & `lng`; tanpa itu jatuh ke urutan `name`.
- `sort=rating` mengurutkan `ratingAvg` lalu `ratingCount` menurun.
- **200**: `Daftar kafe berhasil dimuat` + `meta` paginasi.

### 6.2 `GET /api/cafes/nearby`

Query: `lat` **(wajib)**, `lng` **(wajib)**, `radiusKm` (default `25`), `limit` (default `20`, maks. `50`).

- **200**: `Kafe dalam radius <radiusKm> km berhasil dimuat`, terurut jarak terdekat,
  `meta: { "radiusKm": 30, "origin": { "lat": -7.7829, "lng": 110.3671 } }`.
- **400**: `Parameter lat dan lng wajib dikirim dengan nilai yang valid`.

### 6.3 `GET /api/cafes/:id`

Query opsional `lat`, `lng` untuk `distanceKm`.

- **200**: `Detail kafe berhasil dimuat`.
- **400**: `Format identifier tidak valid.` (id bukan angka).
- **404**: `Kafe tidak ditemukan`.

### 6.4 `POST /api/cafes` (ADMIN)

| Field | Tipe | Wajib | Aturan |
| --- | --- | --- | --- |
| `name` | string | ya | 3–150 karakter |
| `address` | string | ya | Tidak kosong |
| `latitude` | number | ya | -90..90 |
| `longitude` | number | ya | -180..180 |
| `district` | string | tidak | Maks. 80 karakter |
| `priceRange` | string | tidak | `MURAH` (default) / `SEDANG` / `MAHAL` |
| `openTime`, `closeTime` | string | tidak | `HH:mm` (00:00–23:59) atau `null` |
| `facilities` | string[] | tidak | Disimpan sebagai teks dipisah koma |
| `description` | string | tidak | — |
| `photoUrl` | string | tidak | URL foto utama |

- **201**: `Kafe berhasil ditambahkan` — `createdBy` = id admin.
- **400**: `Data kafe belum valid` + `errors[]`.
- **401/403**: belum login / bukan ADMIN.

### 6.5 `PUT /api/cafes/:id` (ADMIN)

Body parsial (field sama seperti POST, semuanya opsional; minimal satu field).

- **200**: `Kafe berhasil diperbarui`.
- **400**: `Data kafe belum valid` atau `Tidak ada data yang diubah`.
- **404**: `Kafe tidak ditemukan`.

### 6.6 `DELETE /api/cafes/:id` (ADMIN)

- **200**: `Kafe berhasil dihapus`, `data: null` (rencana & ulasan kafe ikut terhapus lewat CASCADE).
- **404**: `Kafe tidak ditemukan`.

---

## 7. Ulasan (`/api/cafes/:id/reviews`, `/api/reviews`)

Objek ulasan:

```json
{
  "id": 21,
  "cafeId": 3,
  "cafeName": "Moka Coffee & Eatery",
  "planId": null,
  "userId": 2,
  "userName": "Gardian Athoya Rahman",
  "userAvatarUrl": null,
  "rating": 5,
  "comment": "Tempatnya nyaman dan kopinya enak.",
  "createdAt": "2026-12-28T02:10:00.000Z",
  "updatedAt": "2026-12-28T02:10:00.000Z"
}
```

### 7.1 `GET /api/cafes/:id/reviews`

Auth opsional. Query: `page`, `limit` (default 20, maks. 100), `q` (cari pada komentar atau
nama pengulas).

- **200**: `Daftar ulasan berhasil dimuat`, `meta` = paginasi + `averageRating` (rata-rata
  rating dari hasil filter yang sama, 2 desimal; `0` bila kosong).
- Kafe yang tidak ada atau belum berulasan → `200` dengan `data: []`.
- Bila header Bearer dikirim tetapi tidak valid → `401`.

### 7.2 `POST /api/cafes/:id/reviews`

Bearer. Body: `rating` (bilangan bulat 1–5, wajib), `comment` (opsional, maks. 500), `planId` (opsional).

- **201**: `Ulasan berhasil dikirim`.
- **400**: `Data ulasan belum valid` + `errors[]`.
- **404**: `Kafe tidak ditemukan`.
- **409**: `Anda sudah memberi ulasan untuk kafe ini. Silakan ubah ulasan lama.`
- Efek samping: `ratingAvg` & `ratingCount` kafe dihitung ulang dari tabel `reviews`
  (`ROUND(AVG(rating), 2)` dan `COUNT(*)`).

### 7.3 `GET /api/reviews/me`

Bearer. Query `page`, `limit` (default 20, maks. 100). **200** `Ulasan saya berhasil dimuat`
(terbaru lebih dulu).

### 7.4 `PUT /api/reviews/:id`

Bearer. Body sama dengan `POST` (`rating`, `comment`, `planId`). Hanya pemilik ulasan atau ADMIN.

- **200**: `Ulasan berhasil diperbarui`, rating kafe dihitung ulang.
- **403**: `Anda hanya dapat mengubah ulasan milik sendiri`.
- **404**: `Ulasan tidak ditemukan`.

### 7.5 `DELETE /api/reviews/:id`

Bearer. Hanya pemilik ulasan atau ADMIN.

- **200**: `Ulasan berhasil dihapus`, rating kafe dihitung ulang.
- **403**: `Anda hanya dapat menghapus ulasan milik sendiri`.
- **404**: `Ulasan tidak ditemukan`.

---

## 8. Rencana Nongkrong (`/api/plans`)

Objek rencana:

```json
{
  "id": 5,
  "title": "Nugas bareng di Yellow Truck",
  "description": "...",
  "scheduledAt": "2026-12-28T10:00:00.000Z",
  "maxParticipants": 4,
  "approvedCount": 3,
  "status": "FULL",
  "genderPreference": "ANY",
  "hostId": 4,
  "hostName": "Bagas Prakoso",
  "hostAvatarUrl": null,
  "hostRating": null,
  "cafeId": 4,
  "cafeName": "Yellow Truck Coffee",
  "cafeAddress": "...",
  "cafePhotoUrl": "https://...",
  "cafeLatitude": -7.8081,
  "cafeLongitude": 110.3648,
  "cafeFacilities": ["WiFi", "Area outdoor", "Colokan listrik"],
  "distanceKm": null,
  "isHost": false,
  "myParticipantStatus": "APPROVED",
  "createdAt": "2026-12-28T01:00:00.000Z",
  "updatedAt": "2026-12-28T01:00:00.000Z"
}
```

`isHost` / `myParticipantStatus` dihitung untuk pengguna yang login (tanpa token: `false`/`null`).
`approvedCount` = jumlah peserta `APPROVED`.

### 8.1 `GET /api/plans`

Auth opsional. Query:

| Parameter | Keterangan |
| --- | --- |
| `page`, `limit` | Paginasi (default 1, 10; maks. 100). |
| `q` | Cari pada judul, deskripsi, atau nama kafe. |
| `status` | `OPEN`, `FULL`, `CANCELLED`, `COMPLETED`; nilai lain → `400 "Status harus salah satu dari: OPEN, FULL, CANCELLED, COMPLETED"`. |
| `cafeId` | Filter kafe tertentu. |
| `hostId` | Filter host tertentu. |
| `mine=true` | Hanya rencana milik pengguna yang login. |
| `joined=true` | Hanya rencana dengan keikutsertaan `PENDING`/`APPROVED` milik pengguna yang login. |
| `upcoming=true` | Hanya rencana dengan `scheduledAt >= NOW()`. |
| `sort` | `soonest` (default), `newest`, `distance`, `popular` (jumlah `APPROVED` terbanyak). |
| `lat`, `lng` | Menghitung `distanceKm`; dibutuhkan sort `distance` (tanpa itu jatuh ke `soonest`). |

- **200**: `Daftar rencana nongkrong berhasil dimuat` + `meta` paginasi.

### 8.2 `POST /api/plans`

Bearer.

| Field | Tipe | Wajib | Aturan |
| --- | --- | --- | --- |
| `title` | string | ya | 5–150 karakter |
| `description` | string | tidak | — |
| `cafeId` | integer | ya | Harus kafe yang ada |
| `scheduledAt` | ISO date | ya | Tidak lebih awal dari 60 detik lalu |
| `maxParticipants` | integer | ya | 2–20 |
| `genderPreference` | string | tidak | `ANY` (default), `PRIA`, `WANITA` |

- **201**: `Rencana nongkrong berhasil dibuat` — status awal `OPEN`, `isHost: true`.
- **400**: `Data rencana belum valid` + `errors[]`, atau `Kafe yang dipilih tidak ditemukan`.

### 8.3 `GET /api/plans/:id`

Auth opsional; query `lat`, `lng` untuk `distanceKm`.

- **200**: `Detail rencana berhasil dimuat`.
- **404**: `Rencana nongkrong tidak ditemukan`.

### 8.4 `PUT /api/plans/:id`

Bearer; host atau ADMIN. Body parsial: field sama seperti POST (termasuk `status`). Aturan
jadwal masa lalu **tidak** berlaku saat update (kompatibilitas klien). Minimal satu field.

- **200**: `Rencana nongkrong berhasil diperbarui`.
- **400**: `Data rencana belum valid`, `Kafe yang dipilih tidak ditemukan`, atau `Tidak ada data yang diubah`.
- **403**: `Hanya pembuat rencana yang boleh mengubah data ini`.
- **404**: `Rencana nongkrong tidak ditemukan`.

### 8.5 `DELETE /api/plans/:id`

Bearer; host atau ADMIN.

- **200**: `Rencana nongkrong berhasil dihapus`, `data: null`.
- **403**: `Hanya pembuat rencana yang boleh menghapus data ini`.
- **404**: `Rencana nongkrong tidak ditemukan`.

### 8.6 `PATCH /api/plans/:id/status`

Bearer; host atau ADMIN. Body: `{ "status": "OPEN|FULL|CANCELLED|COMPLETED" }`.

- **200**: `Status rencana berhasil diperbarui`, `data: { "id": 5, "status": "COMPLETED" }`.
- **400**: `Status harus salah satu dari: OPEN, FULL, CANCELLED, COMPLETED`.
- **403**: `Hanya pembuat rencana yang boleh mengubah status`.

---

## 9. Peserta Rencana (`/api/plans/:id/participants`)

Objek peserta:

```json
{
  "id": 16,
  "planId": 5,
  "planTitle": "Nugas bareng di Yellow Truck",
  "planScheduledAt": "2026-12-28T10:00:00.000Z",
  "cafeName": "Yellow Truck Coffee",
  "userId": 2,
  "userName": "Gardian Athoya Rahman",
  "userEmail": "gardian@nongskuy.id",
  "userAvatarUrl": null,
  "userBio": "...",
  "status": "PENDING",
  "note": "Ikut dong, saya bawa laptop juga.",
  "joinedAt": "2026-12-28T02:15:00.000Z"
}
```

### 9.1 `GET /api/plans/:id/participants`

Bearer.

- Host rencana atau ADMIN: melihat **semua** pengaju (urutan `PENDING` dulu, lalu `APPROVED`/`REJECTED`/`LEFT` berdasarkan `joinedAt`), `meta.canManage = true`.
- Pengguna lain: hanya melihat peserta **`APPROVED`**, `meta.canManage = false`.

Respons **200**: `Daftar peserta berhasil dimuat`. **404** `Rencana nongkrong tidak ditemukan`.

### 9.2 `POST /api/plans/:id/participants`

Bearer. Body opsional `{ "note": "..." }` (dipotong maks. 255 karakter).

- **201**: `Permintaan bergabung berhasil dikirim` — status `PENDING`.
- **400**:
  - `Anda adalah pembuat rencana ini`,
  - `Rencana ini sudah berstatus <STATUS> sehingga tidak bisa diikuti`.
- **404**: `Rencana nongkrong tidak ditemukan`.
- **409**:
  - `Anda sudah mengajukan diri pada rencana ini` (masih `PENDING`/`APPROVED`),
  - `Kuota rencana ini sudah penuh` (jumlah `APPROVED` sudah mencapai `maxParticipants`).
- Pengguna yang sebelumnya `REJECTED`/`LEFT` dapat mengajukan ulang; baris lama dihidupkan
  kembali menjadi `PENDING` (tanpa duplikat).
- Seluruh pemeriksaan berjalan dalam transaksi dengan `SELECT ... FOR UPDATE` pada baris rencana.

### 9.3 `PATCH /api/plans/:id/participants/:participantId`

Bearer; host atau ADMIN. Body: `{ "status": "APPROVED" }` atau `{ "status": "REJECTED" }`.

- **200**: `Peserta berhasil disetujui` (APPROVED) atau `Permintaan peserta ditolak` (REJECTED).
- **400**: `Status harus APPROVED atau REJECTED`.
- **403**: `Hanya pembuat rencana yang boleh menyetujui peserta`.
- **404**: `Rencana nongkrong tidak ditemukan` / `Peserta tidak ditemukan pada rencana ini`.
- **409**: `Kuota peserta sudah penuh, tidak bisa menyetujui lagi`.
- Sinkronisasi status otomatis dalam transaksi yang sama:
  `OPEN → FULL` saat `APPROVED` mencapai `maxParticipants`; `FULL → OPEN` saat turun di bawah
  kuota. `CANCELLED` dan `COMPLETED` tidak diubah otomatis.

### 9.4 `DELETE /api/plans/:id/participants/:participantId`

Bearer. Peserta sendiri boleh keluar; host atau ADMIN boleh mengeluarkan peserta mana pun.

- **200**: `Peserta berhasil dikeluarkan dari rencana`, `data: null`.
- **403**: `Anda tidak berhak mengeluarkan peserta ini`.
- **404**: `Rencana nongkrong tidak ditemukan` / `Peserta tidak ditemukan pada rencana ini`.
- Bila rencana `FULL` dan jumlah `APPROVED` turun di bawah kuota → status kembali `OPEN`.

---

## 10. Pengguna — Admin (`/api/users`)

Seluruh endpoint memakai `authenticate` + `requireRole('ADMIN')`. `USER` → `403`.

Objek pengguna (daftar & detail menyertakan `isActive`):

```json
{
  "id": 7,
  "name": "Rizky Ramadhan",
  "email": "rizky@nongskuy.id",
  "phone": "081234567890",
  "bio": "Mahasiswa...",
  "avatarUrl": null,
  "role": "USER",
  "createdAt": "2026-12-28T02:20:00.000Z",
  "isActive": true
}
```

### 10.1 `GET /api/users`

Query: `page`, `limit` (default 10, maks. 100), `q` (cari nama/email), `role` (`ADMIN|USER`).

- **200**: `Daftar pengguna berhasil dimuat` + `meta` paginasi.

### 10.2 `POST /api/users`

Body: `name` (3–100, wajib), `email` (valid, unik, wajib), `password` (≥ 8 karakter + huruf dan
angka sesuai REQ-03, wajib), `role` (`USER` default / `ADMIN`), `phone` (maks. 25), `bio` (maks. 500).

- **201**: `Akun pengguna berhasil dibuat`.
- **400**: `Data pengguna belum valid` + `errors[]`.
- **409**: `Email sudah terdaftar`.

### 10.3 `GET /api/users/:id`

- **200**: `Detail pengguna dimuat`.
- **404**: `Pengguna tidak ditemukan`.

### 10.4 `PUT /api/users/:id`

Body parsial: `name`, `email`, `phone`, `bio`, `role`, `isActive` (boolean), `password`.
Minimal satu field. Email milik pengguna lain → `409 "Email sudah dipakai pengguna lain"`.
Bila `isActive` diubah menjadi `false`, seluruh refresh token pengguna dicabut.

- **200**: `Data pengguna berhasil diperbarui`.
- **400**: pesan validasi atau `Tidak ada data yang diubah`.
- **404**: `Pengguna tidak ditemukan`.
- **409**: `Email sudah dipakai pengguna lain`.

### 10.5 `DELETE /api/users/:id`

- **200**: `Akun pengguna berhasil dihapus`, `data: null`.
- **400**: `Anda tidak dapat menghapus akun sendiri`.
- **404**: `Pengguna tidak ditemukan`.

---

## 11. Statistik — Admin (`/api/stats/summary`)

`GET /api/stats/summary` — Bearer + ADMIN. **200** `Ringkasan dasbor berhasil dimuat`:

```json
{
  "summary": {
    "total_users": 6,
    "total_cafes": 12,
    "total_plans": 10,
    "total_reviews": 20,
    "pending_requests": 4
  },
  "plansByStatus": [
    { "status": "COMPLETED", "total": 1 },
    { "status": "FULL", "total": 1 },
    { "status": "OPEN", "total": 8 }
  ],
  "topCafes": [
    {
      "id": 3,
      "name": "Moka Coffee & Eatery",
      "district": "Kota Yogyakarta",
      "ratingAvg": 4.5,
      "ratingCount": 2,
      "planCount": 1
    }
  ],
  "recentPlans": [
    {
      "id": 10,
      "title": "Ngobrol santai di Kopi Kembang",
      "scheduledAt": "2026-12-25T01:00:00.000Z",
      "status": "COMPLETED",
      "cafeName": "Kopi Kembang",
      "hostName": "Bagas Prakoso"
    }
  ]
}
```

`topCafes` dan `recentPlans` masing-masing maksimal 5 baris (`topCafes` diurutkan
`ratingAvg` lalu `ratingCount` menurun; `recentPlans` berdasarkan `createdAt` terbaru).

---

## 12. Ringkasan Status Code & Error Umum

| Status | Kapan |
| --- | --- |
| `200 OK` | Baca, ubah, hapus, logout, refresh. |
| `201 Created` | Register, buat kafe/rencana/peserta/ulasan/pengguna, kirim ulasan. |
| `400 Bad Request` | Validasi field, parameter wajib hilang (`nearby`), status filter tidak valid, JSON rusak, id bukan angka (`Format identifier tidak valid.`), file salah format/terlalu besar, body update kosong. |
| `401 Unauthorized` | Token tidak ada/tidak valid/kedaluwarsa, kredensial salah, refresh token bermasalah. |
| `403 Forbidden` | Peran tidak cukup, bukan pemilik/host, akun dinonaktifkan. |
| `404 Not Found` | Resource tidak ada atau endpoint tidak dikenal (`Endpoint METHOD URL tidak ditemukan`). |
| `409 Conflict` | Email ganda, pengajuan/ulasan ganda, kuota penuh, bentrok constraint database. |
| `413 Payload Too Large` | Body JSON melebihi 2 MB. |
| `500 Internal Server Error` | Kesalahan tak terduga (detail hanya di log server; `stack` hanya mode development). |

Error tak terduga dari Sequelize/PostgreSQL diterjemahkan middleware pusat:

| Sumber | Status | Pesan |
| --- | --- | --- |
| `SequelizeValidationError` | 400 | `Data yang dikirim belum lengkap atau tidak valid` (`errors[]` per field) |
| Unique `23505` | 409 | `Data sudah ada. Gunakan nilai lain.` |
| Foreign key `23503` | 409 | `Data masih terhubung dengan data lain sehingga tidak bisa diproses.` |
| Format input `22P02` | 400 | `Format identifier tidak valid.` |
| `MulterError` ukuran | 400 | `Ukuran file melebihi batas 5 MB` |
| JSON rusak | 400 | `Body request bukan JSON yang valid` |

## 13. Contoh Penggunaan

### 13.1 Lewat Swagger UI (disarankan untuk demo)

1. Buka `http://localhost:3000/api-docs`.
2. Jalankan **Auth → POST /api/auth/login** dengan `admin@nongskuy.id` / `Admin123` atau
   `gardian@nongskuy.id` / `Gardian123`.
3. Salin `data.accessToken`.
4. Klik **Authorize** di kanan atas, tempel token (tanpa kata `Bearer`), klik **Authorize**.
5. Semua endpoint bertanda gembok bisa langsung diuji dengan tombol **Try it out**.

### 13.2 Lewat curl

```bash
# 1) Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"gardian@nongskuy.id","password":"Gardian123"}'

# 2) Kafe terdekat dari titik UGM
curl "http://localhost:3000/api/cafes/nearby?lat=-7.7829&lng=110.3671&radiusKm=25&limit=5"

# 3) Buat rencana (ganti <TOKEN>)
curl -X POST http://localhost:3000/api/plans \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Nongkrong sore di Moka","description":"Ngobrol santai","cafeId":3,"scheduledAt":"2026-12-29T10:00:00.000Z","maxParticipants":4,"genderPreference":"ANY"}'

# 4) Ajukan bergabung
curl -X POST http://localhost:3000/api/plans/11/participants \
  -H "Authorization: Bearer <TOKEN_PESERTA>" \
  -H "Content-Type: application/json" \
  -d '{"note":"Ikut dong!"}'

# 5) Unggah foto profil
curl -X POST http://localhost:3000/api/auth/me/avatar \
  -H "Authorization: Bearer <TOKEN>" \
  -F "avatar=@foto.jpg"

# 6) Refresh token
curl -X POST http://localhost:3000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"<REFRESH_TOKEN>"}'
```

### 13.3 Smoke test otomatis

Dengan server berjalan dan database sudah di-seed:

```bash
npm run smoke-test
```

Skrip `scripts/smoke-test.js` menjalankan 40 pemeriksaan berurutan (health, login, rotasi
refresh token, RBAC, CRUDS kafe/rencana/peserta/ulasan/pengguna, statistik, validasi) lalu
membersihkan data ujinya sendiri. Hasil lengkap pengujian ada di `docs/PENGUJIAN.md`.
