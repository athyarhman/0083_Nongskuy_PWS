# ERD & Perancangan Basis Data — Nongskuy PWS

> **Link Google Docs (untuk pengumpulan):** `https://docs.google.com/document/d/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` *(ganti dengan link Google Docs milikmu setelah menyalin dokumen ini)*

Dokumen ini menjelaskan rancangan basis data **Nongskuy REST API** (Final Project Pengembangan
Web Service, `0083_Nongskuy_PWS`). Skema dibuat dengan **PostgreSQL** dan didefinisikan melalui
**model Sequelize** (`models/`), lalu dilengkapi `CHECK`, trigger, dan default kolom melalui
`scripts/setup-db.js`.

## 1. Gambaran Umum

Basis data `nongskuy` terdiri atas **6 tabel**:

| Jenis | Tabel | Peran |
| --- | --- | --- |
| Entitas utama | `users` | Akun pengguna dan admin. |
| Entitas utama | `cafes` | Data kafe di Yogyakarta. |
| Entitas utama | `hangout_plans` | Ajakan/rencana nongkrong di sebuah kafe. |
| Entitas utama | `plan_participants` | Pengajuan keikutsertaan pengguna pada rencana (junction). |
| Entitas pendukung | `reviews` | Ulasan & rating pengguna untuk kafe. |
| Entitas pendukung | `refresh_tokens` | Sesi refresh token JWT untuk rotasi & pencabutan. |

Karakter rancangan:

- **Penamaan**: `snake_case` untuk tabel/kolom; API memetakan ke `camelCase` melalui serializer.
- **Primary key**: `BIGSERIAL` (BIGINT + sequence) pada semua tabel.
- **Waktu**: `TIMESTAMPTZ`; `created_at`/`updated_at` diberi `DEFAULT NOW()`, empat tabel utama
  memakai trigger `updated_at`.
- **Koordinat**: `DOUBLE PRECISION`; jarak dihitung dengan Haversine di dalam PostgreSQL.
- **Enum**: `VARCHAR` + `CHECK (... IN (...))`, bukan tipe `ENUM` native agar mudah diubah.
- **Agregat**: `cafes.rating_avg` dan `cafes.rating_count` didenormalisasi dan selalu dihitung
  ulang dari tabel `reviews` setelah create/update/delete ulasan.

## 2. Diagram Relasi Entitas (Mermaid)

```mermaid
erDiagram
    users ||--o{ cafes : "created_by"
    users ||--o{ hangout_plans : "host_id"
    cafes ||--o{ hangout_plans : "cafe_id"
    hangout_plans ||--o{ plan_participants : "plan_id"
    users ||--o{ plan_participants : "user_id"
    cafes ||--o{ reviews : "cafe_id"
    users ||--o{ reviews : "user_id"
    hangout_plans |o--o{ reviews : "plan_id"
    users ||--o{ refresh_tokens : "user_id"

    users {
        bigserial id PK
        varchar(100) name
        varchar(150) email UK
        varchar(255) password_hash
        varchar(25) phone
        text bio
        text avatar_url
        varchar(20) role "ADMIN | USER"
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    refresh_tokens {
        bigserial id PK
        bigint user_id FK
        varchar(80) jti
        varchar(128) token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }

    cafes {
        bigserial id PK
        varchar(150) name
        text address
        varchar(80) district
        float8 latitude
        float8 longitude
        varchar(20) price_range "MURAH | SEDANG | MAHAL"
        time open_time
        time close_time
        text facilities "daftar dipisah koma"
        text description
        text photo_url
        numeric(3_2) rating_avg
        int4 rating_count
        bigint created_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    hangout_plans {
        bigserial id PK
        varchar(150) title
        text description
        bigint host_id FK
        bigint cafe_id FK
        timestamptz scheduled_at
        int4 max_participants "2..20"
        varchar(20) status "OPEN | FULL | CANCELLED | COMPLETED"
        varchar(20) gender_preference "ANY | PRIA | WANITA"
        timestamptz created_at
        timestamptz updated_at
    }

    plan_participants {
        bigserial id PK
        bigint plan_id FK
        bigint user_id FK
        varchar(20) status "PENDING | APPROVED | REJECTED | LEFT"
        varchar(255) note
        timestamptz joined_at
    }

    reviews {
        bigserial id PK
        bigint cafe_id FK
        bigint user_id FK
        bigint plan_id FK
        int4 rating "1..5"
        text comment
        timestamptz created_at
        timestamptz updated_at
    }
```

Catatan pembacaan:

- `||--o{` = tepat satu ke nol/banyak; `|o--o{` = nol/satu ke nol/banyak.
- `cafes.created_by` boleh `NULL` (menjadi `NULL` bila admin pembuat dihapus), sehingga relasi
  `users -> cafes` bersifat opsional di level database.
- `reviews.plan_id` boleh `NULL`; bila rencana dihapus, ulasan tetap tersimpan dengan
  `plan_id = NULL` (`ON DELETE SET NULL`).

## 3. Rincian Tabel

### 3.1 `users`

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| `id` | `BIGSERIAL` | `PRIMARY KEY` | Identitas pengguna. |
| `name` | `VARCHAR(100)` | `NOT NULL` | Nama; 3–100 karakter (validasi API + model). |
| `email` | `VARCHAR(150)` | `NOT NULL`, `UNIQUE` | Login; disimpan huruf kecil. |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Hash bcrypt 10 putaran; dikecualikan dari `defaultScope` Sequelize. |
| `phone` | `VARCHAR(25)` | `NULL` | Nomor telepon opsional. |
| `bio` | `TEXT` | `NULL` | Bio maksimal 500 karakter di API. |
| `avatar_url` | `TEXT` | `NULL` | URL foto profil hasil unggah (`/uploads/...` atau Supabase Storage). |
| `role` | `VARCHAR(20)` | `NOT NULL`, `DEFAULT 'USER'`, `CHECK` | `ADMIN` atau `USER`. |
| `is_active` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` | `false` = dinonaktifkan admin, login ditolak `403`. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu pendaftaran. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Diperbarui trigger. |

- Index: `idx_users_role (role)`
- CHECK: `chk_users_role` → `role IN ('ADMIN', 'USER')`
- Trigger: `trg_users_updated_at`

### 3.2 `refresh_tokens`

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| `id` | `BIGSERIAL` | `PRIMARY KEY` | Identitas baris. |
| `user_id` | `BIGINT` | `NOT NULL`, `FK -> users(id) ON DELETE CASCADE` | Pemilik sesi. |
| `jti` | `VARCHAR(80)` | `NOT NULL` | ID unik token (16 byte acak) di klaim JWT. |
| `token_hash` | `VARCHAR(128)` | `NOT NULL`, `UNIQUE` | SHA-256 refresh token; token asli tidak disimpan. |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` | Kedaluwarsa 7 hari sejak diterbitkan. |
| `revoked_at` | `TIMESTAMPTZ` | `NULL` | Terisi saat logout, rotasi, ganti password, nonaktifkan akun, atau deteksi pemakaian ulang. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu token dibuat. |

- Index: `idx_refresh_tokens_user (user_id)`
- Tanpa `updated_at`/trigger karena baris hanya di-insert dan di-update sekali (pencabutan).

### 3.3 `cafes`

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| `id` | `BIGSERIAL` | `PRIMARY KEY` | Identitas kafe. |
| `name` | `VARCHAR(150)` | `NOT NULL` | Nama kafe; 3–150 karakter. |
| `address` | `TEXT` | `NOT NULL` | Alamat lengkap. |
| `district` | `VARCHAR(80)` | `NULL` | Kecamatan/kota; dipakai filter & pencarian. |
| `latitude` | `DOUBLE PRECISION` | `NOT NULL`, `CHECK` | `-90 .. 90`. |
| `longitude` | `DOUBLE PRECISION` | `NOT NULL`, `CHECK` | `-180 .. 180`. |
| `price_range` | `VARCHAR(20)` | `NOT NULL`, `DEFAULT 'MURAH'`, `CHECK` | `MURAH`, `SEDANG`, `MAHAL`. |
| `open_time`, `close_time` | `TIME` | `NULL` | Format `HH:mm` di API. |
| `facilities` | `TEXT` | `NULL` | Daftar fasilitas dipisah koma; API menerima/mengirim array string. |
| `description` | `TEXT` | `NULL` | Deskripsi kafe. |
| `photo_url` | `TEXT` | `NULL` | URL foto utama kafe (diisi admin lewat JSON). |
| `rating_avg` | `NUMERIC(3,2)` | `NOT NULL`, `DEFAULT 0` | Rata-rata rating (2 desimal) hasil hitung ulang dari `reviews`. |
| `rating_count` | `INTEGER` | `NOT NULL`, `DEFAULT 0` | Jumlah ulasan. |
| `created_by` | `BIGINT` | `NULL`, `FK -> users(id) ON DELETE SET NULL` | Admin pembuat data. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Diperbarui trigger. |

- Index: `idx_cafes_name (name)`, `idx_cafes_district (district)`
- CHECK: `chk_cafes_latitude`, `chk_cafes_longitude`, `chk_cafes_price_range`
- Trigger: `trg_cafes_updated_at`

### 3.4 `hangout_plans`

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| `id` | `BIGSERIAL` | `PRIMARY KEY` | Identitas rencana. |
| `title` | `VARCHAR(150)` | `NOT NULL` | Judul 5–150 karakter. |
| `description` | `TEXT` | `NULL` | Detail ajakan. |
| `host_id` | `BIGINT` | `NOT NULL`, `FK -> users(id) ON DELETE CASCADE` | Pembuat rencana (diambil dari token, bukan body). |
| `cafe_id` | `BIGINT` | `NOT NULL`, `FK -> cafes(id) ON DELETE CASCADE` | Lokasi nongkrong. |
| `scheduled_at` | `TIMESTAMPTZ` | `NOT NULL` | Jadwal; saat create tidak boleh < `now - 60 detik`. |
| `max_participants` | `INTEGER` | `NOT NULL`, `DEFAULT 4`, `CHECK` | 2–20 (kuota peserta `APPROVED`, tidak termasuk host). |
| `status` | `VARCHAR(20)` | `NOT NULL`, `DEFAULT 'OPEN'`, `CHECK` | `OPEN`, `FULL`, `CANCELLED`, `COMPLETED`. |
| `gender_preference` | `VARCHAR(20)` | `NOT NULL`, `DEFAULT 'ANY'`, `CHECK` | `ANY`, `PRIA`, `WANITA` (informatif). |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Diperbarui trigger. |

- Index: `idx_plans_host (host_id)`, `idx_plans_cafe (cafe_id)`, `idx_plans_status (status)`,
  `idx_plans_scheduled (scheduled_at)`
- CHECK: `chk_plans_max_participants`, `chk_plans_status`, `chk_plans_gender_preference`
- Trigger: `trg_hangout_plans_updated_at`

### 3.5 `plan_participants`

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| `id` | `BIGSERIAL` | `PRIMARY KEY` | Identitas baris peserta. |
| `plan_id` | `BIGINT` | `NOT NULL`, `FK -> hangout_plans(id) ON DELETE CASCADE` | Rencana yang diikuti. |
| `user_id` | `BIGINT` | `NOT NULL`, `FK -> users(id) ON DELETE CASCADE` | Pengguna yang mengajukan. |
| `status` | `VARCHAR(20)` | `NOT NULL`, `DEFAULT 'PENDING'`, `CHECK` | `PENDING`, `APPROVED`, `REJECTED`, `LEFT`. |
| `note` | `VARCHAR(255)` | `NULL` | Catatan pengajuan; API memotong > 255 karakter. |
| `joined_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu pengajuan (diperbarui saat mengajukan ulang). |

- Constraint unik: `plan_participants_plan_id_user_id_key UNIQUE (plan_id, user_id)` — satu
  pengguna maksimal satu baris per rencana; pengguna yang `REJECTED`/`LEFT` dapat mengajukan
  ulang dengan menghidupkan kembali baris lama menjadi `PENDING`.
- Index: `idx_participants_plan (plan_id)`, `idx_participants_user (user_id)`
- CHECK: `chk_participants_status`
- Tanpa trigger (tidak ada kolom `updated_at`).

### 3.6 `reviews`

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| `id` | `BIGSERIAL` | `PRIMARY KEY` | Identitas ulasan. |
| `cafe_id` | `BIGINT` | `NOT NULL`, `FK -> cafes(id) ON DELETE CASCADE` | Kafe yang diulas. |
| `user_id` | `BIGINT` | `NOT NULL`, `FK -> users(id) ON DELETE CASCADE` | Penulis ulasan. |
| `plan_id` | `BIGINT` | `NULL`, `FK -> hangout_plans(id) ON DELETE SET NULL` | Rencana asal (opsional). |
| `rating` | `INTEGER` | `NOT NULL`, `CHECK` | Bilangan bulat 1–5. |
| `comment` | `TEXT` | `NULL` | Komentar maksimal 500 karakter di API. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Diperbarui trigger. |

- Constraint unik: `reviews_cafe_id_user_id_key UNIQUE (cafe_id, user_id)` — satu ulasan per
  pengguna per kafe (pelanggaran dibalas `409`).
- Index: `idx_reviews_cafe (cafe_id)`, `idx_reviews_user (user_id)`
- CHECK: `chk_reviews_rating`
- Trigger: `trg_reviews_updated_at`

## 4. Kardinalitas & Aturan Bisnis

| No | Relasi | Kardinalitas | Implementasi |
| --- | --- | --- | --- |
| 1 | `users -> hangout_plans` | 1 : N | `host_id NOT NULL`, FK `CASCADE`. |
| 2 | `cafes -> hangout_plans` | 1 : N | `cafe_id NOT NULL`, FK `CASCADE`. |
| 3 | `users <-> hangout_plans` via `plan_participants` | N : M | Tabel pivot, `UNIQUE (plan_id, user_id)`. |
| 4 | `users -> cafes` | 1 : N (opsional) | `created_by` nullable, FK `SET NULL`. |
| 5 | `cafes -> reviews` | 1 : N | `cafe_id NOT NULL`, FK `CASCADE`. |
| 6 | `users -> reviews` | 1 : N | `user_id NOT NULL`, FK `CASCADE`, unik per `(cafe_id, user_id)`. |
| 7 | `hangout_plans -> reviews` | 1 : N (opsional) | `plan_id` nullable, FK `SET NULL`. |
| 8 | `users -> refresh_tokens` | 1 : N | `user_id NOT NULL`, FK `CASCADE`. |

Aturan bisnis yang ditegakkan di lapisan API/service:

1. **Host tidak boleh bergabung ke rencananya sendiri** → `400 "Anda adalah pembuat rencana ini"`.
   Kuota hanya menghitung peserta `APPROVED` (host tidak termasuk).
2. **Hanya host atau ADMIN** yang boleh mengubah/menghapus rencana, mengubah status, dan
   menyetujui/menolak peserta (`403` untuk pengguna lain).
3. **Rencana hanya dapat diikuti saat berstatus `OPEN`.** Pengajuan ganda saat masih
   `PENDING`/`APPROVED` ditolak `409`. Kuota penuh ditolak `409` saat pengajuan/persetujuan.
4. **Sinkronisasi status otomatis**: `OPEN → FULL` ketika jumlah `APPROVED` mencapai
   `max_participants`; `FULL → OPEN` ketika turun di bawah kuota. Status `CANCELLED` dan
   `COMPLETED` tidak diubah otomatis. Perubahan status `FULL`/`OPEN` manual lewat
   `PATCH /api/plans/:id/status` juga tersedia untuk host/ADMIN.
5. **Non-host/non-ADMIN hanya melihat peserta `APPROVED`** pada
   `GET /api/plans/:id/participants` (REQ-38); host/ADMIN melihat semua pengaju dengan
   `PENDING` di urutan pertama dan `meta.canManage = true`.
6. **Satu ulasan per pengguna per kafe** (`409`). Mengubah/menghapus ulasan hanya boleh pemilik
   atau ADMIN (`403`).
7. **Rating kafe selalu dihitung ulang** dengan `ROUND(AVG(rating), 2)` dan `COUNT(*)` dari
   tabel `reviews` setiap kali ulasan dibuat, diubah, atau dihapus (REQ-42). Bila ulasan
   terakhir dihapus, nilainya kembali `0` / `0`.
8. **Admin tidak dapat menghapus akunnya sendiri** (`400`). Menonaktifkan akun (`isActive=false`)
   langsung mencabut seluruh refresh token pengguna tersebut; login berikutnya ditolak `403`.
9. **Penghapusan berantai**: menghapus kafe menghapus rencana & ulasan kafe tersebut; menghapus
   rencana menghapus peserta & mengosongkan `reviews.plan_id`; menghapus pengguna menghapus
   rencana, peserta, ulasan, dan refresh token miliknya.

## 5. Integritas Data

### 5.1 CHECK Constraint (9 buah)

| Constraint | Tabel | Ekspresi |
| --- | --- | --- |
| `chk_users_role` | `users` | `role IN ('ADMIN', 'USER')` |
| `chk_cafes_latitude` | `cafes` | `latitude BETWEEN -90 AND 90` |
| `chk_cafes_longitude` | `cafes` | `longitude BETWEEN -180 AND 180` |
| `chk_cafes_price_range` | `cafes` | `price_range IN ('MURAH', 'SEDANG', 'MAHAL')` |
| `chk_plans_max_participants` | `hangout_plans` | `max_participants BETWEEN 2 AND 20` |
| `chk_plans_status` | `hangout_plans` | `status IN ('OPEN', 'FULL', 'CANCELLED', 'COMPLETED')` |
| `chk_plans_gender_preference` | `hangout_plans` | `gender_preference IN ('ANY', 'PRIA', 'WANITA')` |
| `chk_participants_status` | `plan_participants` | `status IN ('PENDING', 'APPROVED', 'REJECTED', 'LEFT')` |
| `chk_reviews_rating` | `reviews` | `rating BETWEEN 1 AND 5` |

Constraint `CHECK` tidak dapat dinyatakan lewat model Sequelize, sehingga ditambahkan oleh
`scripts/setup-db.js` setelah `sequelize.sync({ force: true })`, lalu diverifikasi ulang oleh
skrip yang sama.

### 5.2 Trigger `set_updated_at()`

```sql
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

| Trigger | Tabel |
| --- | --- |
| `trg_users_updated_at` | `users` |
| `trg_cafes_updated_at` | `cafes` |
| `trg_hangout_plans_updated_at` | `hangout_plans` |
| `trg_reviews_updated_at` | `reviews` |

### 5.3 UNIQUE Constraint

| Constraint | Tabel | Mencegah |
| --- | --- | --- |
| `users_email_key` | `users` | Email ganda. |
| `refresh_tokens_token_hash_key` | `refresh_tokens` | Hash token tercatat dua kali. |
| `plan_participants_plan_id_user_id_key` | `plan_participants` | Pengajuan ganda pada satu rencana. |
| `reviews_cafe_id_user_id_key` | `reviews` | Dua ulasan pengguna yang sama untuk satu kafe. |

Pelanggaran unik (kode PostgreSQL `23505`) diterjemahkan middleware error menjadi `409`
dengan nama kolom/constraint pada `errors[0].field`.

### 5.4 12 Index Bernama

| Index | Kolom | Alasan |
| --- | --- | --- |
| `idx_users_role` | `users(role)` | Filter daftar pengguna per peran (admin). |
| `idx_refresh_tokens_user` | `refresh_tokens(user_id)` | Pencabutan seluruh sesi satu pengguna. |
| `idx_cafes_name` | `cafes(name)` | Pencarian/urutan nama kafe. |
| `idx_cafes_district` | `cafes(district)` | Filter kecamatan. |
| `idx_plans_host` | `hangout_plans(host_id)` | Filter `hostId` / `mine=true`. |
| `idx_plans_cafe` | `hangout_plans(cafe_id)` | Filter `cafeId`. |
| `idx_plans_status` | `hangout_plans(status)` | Filter status & agregasi dasbor. |
| `idx_plans_scheduled` | `hangout_plans(scheduled_at)` | Urutan `soonest` dan filter `upcoming`. |
| `idx_participants_plan` | `plan_participants(plan_id)` | Hitung & daftar peserta per rencana. |
| `idx_participants_user` | `plan_participants(user_id)` | Filter `joined=true`. |
| `idx_reviews_cafe` | `reviews(cafe_id)` | Daftar ulasan kafe & agregasi rating. |
| `idx_reviews_user` | `reviews(user_id)` | Daftar "ulasan saya". |

Index didefinisikan pada opsi `indexes` tiap model (dengan nama kolom snake_case) sehingga
terbentuk otomatis saat `sequelize.sync()`, lalu diverifikasi keberadaannya oleh
`scripts/setup-db.js` melalui `pg_indexes`.

### 5.5 Transaksi Kuota (Sequelize + Row Lock)

Operasi peserta (`joinPlan`, `updateParticipantStatus`, `removeParticipant`) dijalankan dalam
`sequelize.transaction(async (transaction) => { ... })` dengan penguncian baris rencana:

```js
const plan = await HangoutPlan.findByPk(planId, {
  transaction,
  lock: transaction.LOCK.UPDATE, // SELECT ... FOR UPDATE
});
```

Di dalam transaksi yang sama dilakukan: cek host/otorisasi → hitung peserta `APPROVED` →
insert/update peserta → sinkronkan status `OPEN ↔ FULL`. Bila terjadi `throw` (misalnya kuota
penuh `409`), Sequelize otomatis `ROLLBACK`. Dengan begitu dua permintaan bersamaan tidak dapat
melampaui `max_participants`.

## 6. Contoh Query Analitis

### 6.1 Kafe terdekat (Haversine)

Ekspresi ini ditulis sebagai `Sequelize.literal` dengan alias tabel `"Cafe"` pada
`services/cafe.service.js` dan `"cafe"` (alias asosiasi) pada `services/plan.service.js`:

```sql
SELECT c.*,
       (6371 * ACOS(GREATEST(-1.0, LEAST(1.0,
          COS(RADIANS(-7.7829)) * COS(RADIANS(c.latitude)) *
          COS(RADIANS(c.longitude) - RADIANS(110.3671)) +
          SIN(RADIANS(-7.7829)) * SIN(RADIANS(c.latitude))
       )))) AS distance_km
FROM cafes c
ORDER BY distance_km ASC
LIMIT 10;
```

Untuk `GET /api/cafes/nearby`, ekspresi yang sama dipakai pada `WHERE distance_km <= radiusKm`
(`Sequelize.where` + `Op.lte`) dan `ORDER BY distance_km ASC`.

### 6.2 Relevansi nilai denormalisasi rating

```sql
SELECT c.id, c.name,
       COUNT(r.id) AS rating_count_calculated,
       ROUND(AVG(r.rating)::numeric, 2) AS rating_avg_calculated,
       c.rating_count, c.rating_avg
FROM cafes c
LEFT JOIN reviews r ON r.cafe_id = c.id
GROUP BY c.id
ORDER BY rating_avg_calculated DESC NULLS LAST;
```

### 6.3 Sinkronisasi rating yang dijalankan aplikasi

`recalculateCafeRating(cafeId)` di `services/review.service.js`:

```sql
UPDATE cafes
SET rating_avg = COALESCE((
      SELECT ROUND(AVG(rating)::numeric, 2) FROM reviews WHERE cafe_id = $1
    ), 0),
    rating_count = (
      SELECT COUNT(*) FROM reviews WHERE cafe_id = $1
    )
WHERE id = $1;
```

(Di Sequelize dijalankan lewat `Review.findOne` berisi `ROUND(AVG(rating))` dan `COUNT(id)`,
lalu `Cafe.update`.)

## 7. Data Seed (`npm run db:seed`)

Skrip seed berjalan dalam satu transaksi, mengosongkan tabel dengan
`TRUNCATE reviews, plan_participants, hangout_plans, cafes, refresh_tokens, users RESTART IDENTITY CASCADE`,
lalu mengisi:

| Tabel | Jumlah | Keterangan |
| --- | --- | --- |
| `users` | 6 | 1 ADMIN (`admin@nongskuy.id`) + 5 USER (`gardian`, `sinta`, `bagas`, `nabila`, `rangga`). |
| `cafes` | 12 | Kafe nyata di sekitar Yogyakarta & Sleman beserta koordinat. |
| `hangout_plans` | 10 | 8 `OPEN`, 1 `FULL` (kuota tepat terisi), 1 `COMPLETED`; jadwal relatif terhadap waktu seed. |
| `plan_participants` | 15 | Campuran `APPROVED` dan `PENDING` (4 `PENDING`). |
| `reviews` | 20 | Rating 3–5 tersebar pada 12 kafe. |

Setelah seed, `rating_avg` dan `rating_count` kafe disinkronkan dari tabel `reviews` dengan
agregat SQL yang sama seperti perhitungan ulasan.

## 8. Catatan untuk Pengumpulan

1. Buka [Mermaid Live Editor](https://mermaid.live) atau diagrams.net, tempel blok Mermaid pada
   Bagian 2, ekspor gambar, lalu salin seluruh dokumen ini ke Google Docs.
2. Atur berbagi Google Docs menjadi *Anyone with the link — Viewer*, lalu ganti tautan
   placeholder di bagian atas dokumen ini dan di `README.md`.
3. Diagram dan tabel pada dokumen ini sesuai dengan skema nyata hasil `npm run db:setup`
   (6 tabel, 12 index, 9 CHECK, 4 trigger, 4 UNIQUE).
