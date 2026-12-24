# Panduan Deployment — GitHub, Supabase, dan Vercel

Dokumen ini berisi langkah lengkap mempublikasikan **Nongskuy REST API**
(`0083_Nongskuy_PWS`) ke GitHub, database cloud Supabase, dan Vercel sehingga
endpoint serta Swagger UI dapat diakses online.

> Semua berkas konfigurasi sudah tersedia di repositori (`vercel.json`,
> `config/config.js`, `config/app.js`, `models/index.js`,
> `services/storage.service.js`). Yang dibutuhkan hanya akun GitHub, Supabase,
> dan Vercel milikmu, lalu mengikuti langkah di bawah.

## 1. Gambaran Arsitektur Produksi

```text
Android / Swagger UI / Postman
              │  HTTPS
              ▼
   Vercel Serverless Function (index.js → Express app)
       │                         │
       │ Sequelize + pg (SSL)    │ Supabase Storage REST API
       ▼                         ▼
   Supabase PostgreSQL       Bucket "nongskuy" (public)
   (POSTGRES_URL)            (SUPABASE_URL + SERVICE_ROLE_KEY)
```

| Komponen | Lokal (development) | Online (production) |
| --- | --- | --- |
| Server | `npm start` → `http://localhost:3000` | Vercel (`@vercel/node`, semua rute → `index.js`) |
| Database | PostgreSQL lokal (`DB_*`) | Supabase (`POSTGRES_URL`, SSL, pooler) |
| Berkas avatar | Folder `uploads/` (`STORAGE_DRIVER=local`) | Supabase Storage (`STORAGE_DRIVER=supabase`) |
| Swagger UI | `http://localhost:3000/api-docs` | `https://<domain-vercel>/api-docs` |

## 2. Prasyarat

- Git dan Node.js ≥ 18 di komputer.
- Akun [GitHub](https://github.com), [Supabase](https://supabase.com), dan
  [Vercel](https://vercel.com) (boleh masuk memakai akun GitHub).
- Repositori lokal sudah memiliki riwayat commit bertahap (`git log --oneline`,
  minimal 25 commit).
- `.env` **tidak boleh** ikut ter-commit (sudah masuk `.gitignore`).

## 3. Langkah 1 — Publikasikan ke GitHub

### 3.1 Buat repositori kosong

1. Buka <https://github.com/new>.
2. Repository name: **`0083_Nongskuy_PWS`**.
3. Pilih **Public** (agar dapat diperiksa dosen/asisten), **jangan** centang
   *Add a README file*, *.gitignore*, atau *license* (supaya tidak bentrok
   dengan repositori lokal).
4. Klik **Create repository**.

### 3.2 Hubungkan dan unggah riwayat lokal

Jalankan di folder project:

```powershell
cd "C:\Users\FSOS\Documents\Default Project\0083_Nongskuy_PWS"

# Pastikan tidak ada perubahan yang belum di-commit
git status

# Hubungkan ke repositori GitHub (ganti <username>)
git remote add origin https://github.com/<username>/0083_Nongskuy_PWS.git

# Pastikan branch bernama main
git branch -M main
```

Agar unggahan tetap bertahap (bukan satu push sekaligus), lihat daftar commit
lalu push per kelompok commit. Setiap `<sha>` adalah commit tujuan kelompok
(misalnya commit ke-5, ke-10, ke-15, ...):

```powershell
git log --reverse --format="%h %s"

# Contoh: push bertahap per 5 commit (ganti <sha5>, <sha10>, ... dengan hash nyata)
git push -u origin <sha5>:main
git push origin <sha10>:main
git push origin <sha15>:main
git push origin <sha20>:main
git push origin main
```

> Semua `<sha>` berada pada satu garis riwayat yang berurutan sehingga setiap
> push berikutnya otomatis *fast-forward* dan **tidak perlu force-push**.
> Alternatif yang lebih singkat: `git push -u origin main` — seluruh commit
> tetap terunggah sebagai commit terpisah (tidak di-squash), hanya satu kali
> push. Untuk memenuhi semangat "tidak push sekaligus", gunakan push bertahap.

Verifikasi di halaman GitHub: branch `main` berisi kode lengkap, jumlah commit
≥ 25, dan **tidak ada** `.env` maupun kredensial.

### 3.3 Update progress mingguan berikutnya

Setiap ada perkembangan baru, lakukan commit kecil lalu push:

```powershell
git add <berkas>
git commit -m "docs(readme): perbarui progress minggu ke-N"
git push
```

Perbarui juga bagian **Log Progress Mingguan** di `README.md`.

## 4. Langkah 2 — Siapkan Database Supabase

### 4.1 Buat project

1. Masuk ke <https://supabase.com/dashboard> → **New project**.
2. Isi nama project (mis. `nongskuy-pws`), password database yang kuat, dan
   region terdekat (mis. Singapore / Southeast Asia).
3. Tunggu hingga project siap (± 1–2 menit).

### 4.2 Ambil connection string

1. Buka **Project Settings → Database → Connection string**.
2. Pilih tab **URI** dan gunakan **Connection Pooling** (pooler), bukan direct
   connection (koneksi langsung IPv6-only dan dapat gagal dari Vercel).
   - **Session pooler** (port `5432`, direkomendasikan untuk kesederhanaan), atau
   - **Transaction pooler** (port `6543`).
3. Contoh bentuk URL (ganti `<PROJECT_REF>`, `<REGION>`, `<DB_PASSWORD>`):

```text
postgresql://postgres.<PROJECT_REF>:<DB_PASSWORD>@aws-0-<REGION>.pooler.supabase.com:5432/postgres?sslmode=require
```

Catatan teknis:

- Kode (`models/index.js`) menghapus parameter `sslmode` dari URL lalu mengatur
  SSL secara eksplisit (`ssl: { require: true, rejectUnauthorized: false }`)
  agar kompatibel dengan driver `pg` di Vercel.
- Karakter khusus pada password harus di-*URL-encode* (mis. `@` → `%40`).
- Jangan pernah menulis connection string ini ke berkas yang di-commit.

### 4.3 Buat tabel, constraint, trigger, lalu isi data awal

Jalankan dari komputer lokal dengan `NODE_ENV=production` dan `POSTGRES_URL`
diarahkan ke Supabase. Variabel lingkungan shell akan mengalahkan nilai di
`.env` (dotenv tidak menimpa variabel yang sudah ada).

**PowerShell:**

```powershell
$env:NODE_ENV = "production"
$env:POSTGRES_URL = "postgresql://postgres.<PROJECT_REF>:<DB_PASSWORD>@aws-0-<REGION>.pooler.supabase.com:5432/postgres?sslmode=require"

npm run db:setup   # membuat 6 tabel, 12 index, 9 CHECK, 4 trigger, verifikasi
npm run db:seed    # mengisi 6 user, 12 kafe, 10 rencana, 15 peserta, 20 ulasan
```

**Git Bash / WSL:**

```bash
NODE_ENV=production POSTGRES_URL="postgresql://..." npm run db:setup
NODE_ENV=production POSTGRES_URL="postgresql://..." npm run db:seed
```

Setelah selesai, tutup terminal atau kembalikan variabel ke mode lokal:

```powershell
Remove-Item Env:NODE_ENV
Remove-Item Env:POSTGRES_URL
```

> **Peringatan:** `db:setup` memakai `sequelize.sync({ force: true })` sehingga
> **menghapus lalu membuat ulang seluruh tabel**, dan `db:seed` melakukan
> `TRUNCATE ... RESTART IDENTITY CASCADE`. Jalankan hanya saat inisialisasi
> atau ketika ingin mereset data demo. **Jangan** menjalankan keduanya pada
> database produksi yang sudah berisi data penting.

Alternatif tanpa terminal: jalankan isi skema secara manual lewat **SQL Editor**
Supabase tidak disarankan karena skrip juga menambahkan CHECK, trigger, dan
verifikasi index; gunakan perintah di atas.

Data awal yang terbentuk: 6 pengguna (1 ADMIN + 5 USER), 12 kafe, 10 rencana
nongkrong, 15 peserta, dan 20 ulasan dengan akun demo:

| Peran | Email | Password |
| --- | --- | --- |
| ADMIN | `admin@nongskuy.id` | `Admin123` |
| USER | `gardian@nongskuy.id` | `Gardian123` |
| USER | `sinta@nongskuy.id` | `Sinta123` |
| USER | `bagas@nongskuy.id` | `Bagas123` |
| USER | `nabila@nongskuy.id` | `Nabila123` |
| USER | `rangga@nongskuy.id` | `Rangga123` |

## 5. Langkah 3 — Siapkan Supabase Storage (Foto Profil)

Vercel Serverless memakai filesystem sementara/read-only, sehingga unggahan
avatar harus disimpan di cloud storage.

1. Buka **Storage** di dashboard Supabase → **New bucket**.
2. Nama bucket: **`nongskuy`** (sama dengan `SUPABASE_BUCKET`).
3. Aktifkan **Public bucket** agar `avatarUrl` dapat dibuka tanpa token.
4. (Opsional) Batasi ukuran berkas ± 5 MB dan MIME `image/jpeg, image/png, image/webp`.
5. Ambil **Project URL** (`https://<PROJECT_REF>.supabase.co`) dari
   **Project Settings → API**.
6. Salin **`service_role` key** dari bagian **Project API keys** (bukan `anon`
   key). Kunci ini hanya disimpan sebagai environment variable Vercel.

Cara kerja kode (`services/storage.service.js`):

- Driver `supabase` memakai Multer `memoryStorage()`, memvalidasi MIME
  JPG/PNG/WEBP dan ukuran maks. 5 MB, membuat nama acak
  `<timestamp>-<12 hex>.<ext>`, lalu mengunggah buffer ke
  `${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/${filename}` dengan
  header `Authorization: Bearer <service_role>` dan `apikey`.
- URL publik yang dikembalikan: `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/${filename}`
  lalu disimpan pada kolom `users.avatar_url`.
- Jika bucket tidak publik, unggahan tetap berhasil tetapi URL tidak dapat
  diakses publik.

## 6. Langkah 4 — Deploy ke Vercel

### 6.1 Import repositori

1. Masuk ke <https://vercel.com/new>.
2. Pilih repositori GitHub **`0083_Nongskuy_PWS`** → **Import**.
3. **Framework Preset:** `Other`.
4. **Root Directory:** `./` (biarkan default).
5. **Build Command** dan **Output Directory:** kosongkan (tidak ada proses build;
   Vercel memakai `vercel.json` dengan `@vercel/node` dan rewrite semua rute ke
   `index.js`).
6. Buka **Environment Variables**, lalu tambahkan variabel berikut untuk
   environment **Production** (dan **Preview** bila perlu):

| Variabel | Nilai | Wajib | Keterangan |
| --- | --- | --- | --- |
| `NODE_ENV` | `production` | ya | Mengaktifkan konfigurasi `production` (`POSTGRES_URL` + SSL) dan mewajibkan JWT secret. |
| `POSTGRES_URL` | `postgresql://postgres.<ref>:<pass>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require` | ya | Connection string pooler Supabase (bagian 4.2). |
| `JWT_ACCESS_SECRET` | string acak panjang (≥ 32 byte) | ya | Wajib diisi di production; server menolak start bila kosong. |
| `JWT_REFRESH_SECRET` | string acak panjang, **berbeda** dari access secret | ya | Wajib diisi di production. |
| `JWT_ACCESS_EXPIRES` | `15m` | tidak | Default `15m`. |
| `JWT_REFRESH_DAYS` | `7` | tidak | Default `7` hari. |
| `STORAGE_DRIVER` | `supabase` | ya | Tanpa ini default `local` dan unggahan avatar gagal di Vercel. |
| `SUPABASE_URL` | `https://<PROJECT_REF>.supabase.co` | ya | Project URL Supabase. |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJ...` (service_role) | ya | Rahasia; jangan dibagikan/di-commit. |
| `SUPABASE_BUCKET` | `nongskuy` | tidak | Default `nongskuy`; sesuaikan nama bucket. |
| `PUBLIC_BASE_URL` | `https://<domain-vercel>` | tidak | Hanya dipakai untuk URL avatar driver `local`; pada driver `supabase` tidak diperlukan. |
| `UPLOAD_DIR` | — | tidak | Tidak dipakai pada driver `supabase`. |

Membuat secret acak (opsional, PowerShell):

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Jalankan dua kali dan gunakan hasilnya untuk `JWT_ACCESS_SECRET` dan
`JWT_REFRESH_SECRET`.

> Jangan mengisi `DB_HOST`, `DB_USER`, `DB_PASS`, `DB_DATABASE` di Vercel;
> mode production hanya membaca `POSTGRES_URL`.

7. Klik **Deploy** dan tunggu hingga selesai.
8. Vercel memberi domain seperti `https://0083-nongskuy-pws.vercel.app`
   (domain aktual dapat berbeda; lihat dashboard project → **Domains**).

### 6.2 Deploy melalui Vercel CLI (alternatif)

```powershell
npm install -g vercel
vercel login
vercel link          # pilih project / buat baru
vercel env add POSTGRES_URL production
vercel env add JWT_ACCESS_SECRET production
vercel env add JWT_REFRESH_SECRET production
vercel env add STORAGE_DRIVER production        # isi: supabase
vercel env add SUPABASE_URL production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
vercel env add SUPABASE_BUCKET production       # isi: nongskuy
vercel --prod
```

### 6.3 Setelah deploy

- Setiap `git push` ke branch `main` otomatis memicu deployment produksi baru.
- Deployment **tidak** menjalankan `db:setup`/`db:seed`; struktur database
  dikelola lewat langkah 4.3.

## 7. Langkah 5 — Verifikasi Online

Ganti `<domain-vercel>` dengan domain dari Vercel.

| Pemeriksaan | URL / Perintah | Hasil yang diharapkan |
| --- | --- | --- |
| Health check | `GET https://<domain-vercel>/api/health` | `200`, `data.database = "connected"` |
| Halaman informasi | `GET https://<domain-vercel>/` | `200`, berisi tautan `/api-docs` |
| Swagger UI | `https://<domain-vercel>/api-docs` | Halaman Swagger UI terbuka, 36 operasi |
| OpenAPI JSON | `https://<domain-vercel>/api-docs.json` | JSON OpenAPI 3.0.3 |
| Endpoint publik | `GET https://<domain-vercel>/api/cafes?limit=2` | `200`, daftar kafe hasil seed |
| Endpoint terproteksi tanpa token | `GET https://<domain-vercel>/api/users` | `401` |
| Endpoint admin dengan token USER | `GET https://<domain-vercel>/api/users` (Bearer user) | `403` |

Uji Swagger UI online (untuk demo):

1. Buka `https://<domain-vercel>/api-docs`.
2. Jalankan **Auth → POST /api/auth/login** dengan `admin@nongskuy.id` / `Admin123`.
3. Salin `data.accessToken` dari respons.
4. Klik **Authorize** → tempel token (tanpa awalan `Bearer `) → **Authorize**.
5. Coba endpoint berikon gembok, misalnya `GET /api/users` atau `GET /api/stats/summary`.
6. Uji unggah avatar: **Auth → POST /api/auth/me/avatar** → pilih file PNG/JPG → Execute;
   pastikan `data.avatarUrl` mengarah ke `https://<PROJECT_REF>.supabase.co/storage/v1/object/public/nongskuy/...`
   dan dapat dibuka di browser.

Uji otomatis 40 pemeriksaan terhadap server online (database harus sudah di-seed):

```powershell
$env:SMOKE_BASE_URL = "https://<domain-vercel>/api"
npm run smoke-test
Remove-Item Env:SMOKE_BASE_URL
```

Smoke test membuat data uji sementara (pengguna, kafe, rencana, peserta,
ulasan) lalu menghapusnya kembali; akun demo `gardian@nongskuy.id` dan
`admin@nongskuy.id` dipakai untuk login.

## 8. Langkah 6 — Lengkapi Tautan Pengumpulan

Setelah semua online, ganti placeholder berikut:

1. **`README.md`**: link GitHub, link Vercel, link Swagger online, link ERD
   Google Docs, link Use Case Google Docs.
2. **`docs/ERD.md`** dan **`docs/USE_CASE.md`**: salin isi ke Google Docs,
   ekspor diagram Mermaid (mis. lewat <https://mermaid.live>) lalu sisipkan
   sebagai gambar, atur berbagi *Anyone with the link — Viewer*, dan ganti
   placeholder tautan di bagian atas dokumen.
3. **`docs/API.md`**: ganti `https://<domain-vercel-kamu>` dengan domain nyata.
4. Lakukan commit dan push perubahan tautan.

## 9. Troubleshooting

| Gejala | Penyebab umum | Solusi |
| --- | --- | --- |
| Deploy gagal: `Environment variable JWT_ACCESS_SECRET wajib diisi pada mode production` | Secret belum diisi di Vercel | Tambahkan `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` lalu redeploy. |
| `Environment variable POSTGRES_URL belum diisi` | `POSTGRES_URL` salah environment | Pastikan ditambahkan untuk **Production** lalu redeploy. |
| `self-signed certificate` / error SSL | URL memakai parameter SSL yang tidak cocok | Gunakan URL pooler resmi dari dashboard; kode sudah menghapus `sslmode` dan memakai `rejectUnauthorized: false`. |
| `Tenant or user not found` | Username pooler salah | Gunakan format `postgres.<PROJECT_REF>` (dengan titik), bukan sekadar `postgres`. |
| `relation "users" does not exist` | Database Supabase belum di-setup | Jalankan langkah 4.3 (`db:setup` lalu `db:seed`). |
| `too many connections` / koneksi habis | Pooler tidak dipakai atau koneksi lokal menumpuk | Gunakan connection pooling Supabase (port 5432/6543). Pool aplikasi dibatasi 3 koneksi. |
| `timeout expired` saat query pertama | Cold start / pooler region jauh | Coba lagi; pilih region Supabase terdekat. |
| Unggah avatar `500 EROFS` / `ENOENT: .../uploads` | `STORAGE_DRIVER` masih `local` di Vercel | Set `STORAGE_DRIVER=supabase` beserta `SUPABASE_*`, lalu redeploy. |
| `500 Penyimpanan cloud (Supabase Storage) belum dikonfigurasi` | `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` kosong | Lengkapi environment variable lalu redeploy. |
| `500 Gagal mengunggah foto ke penyimpanan cloud` | Bucket belum ada / nama salah / key bukan `service_role` | Buat bucket `nongskuy`, isi `SUPABASE_BUCKET` sesuai, pakai service_role key. Lihat log function di Vercel. |
| URL avatar terbuka tetapi `403`/`400` | Bucket tidak publik | Ubah bucket menjadi **Public** di Supabase Storage. |
| `404` pada `/api/...` di Vercel | Rewrite `vercel.json` tidak terpakai | Pastikan root directory project benar dan `vercel.json` ikut ter-commit. |
| Swagger UI online terbuka tetapi **Try it out** gagal karena CORS | Browser memblokir permintaan lintas domain | CORS di `index.js` sudah mengizinkan semua origin (`cors()`); pastikan tidak ada ekstensi browser/adblock yang memblokir. |
| `401` terus setelah login | Access token kedaluwarsa (15 menit) | Jalankan `POST /api/auth/refresh` dengan `refreshToken`, atau login ulang. |
| Smoke test gagal `401 Email atau password salah` | Database belum di-seed | Jalankan `db:seed` pada database yang dituju. |

## 10. Checklist Deployment

- [ ] Repositori GitHub `0083_Nongskuy_PWS` berisi seluruh kode, ≥ 25 commit, tanpa `.env`.
- [ ] Project Supabase dibuat; `POSTGRES_URL` pooler tersimpan.
- [ ] `db:setup` dan `db:seed` dijalankan ke Supabase (6 tabel, 12 index, 9 CHECK, 4 trigger).
- [ ] Bucket Supabase Storage `nongskuy` dibuat dan **Public**.
- [ ] Environment variable Vercel lengkap (`NODE_ENV`, `POSTGRES_URL`,
      `JWT_*`, `STORAGE_DRIVER=supabase`, `SUPABASE_*`).
- [ ] `https://<domain-vercel>/api/health` → `200 connected`.
- [ ] `https://<domain-vercel>/api-docs` dapat dibuka dan **Authorize** berfungsi.
- [ ] `npm run smoke-test` dengan `SMOKE_BASE_URL` online → 40/40 lulus.
- [ ] Unggah avatar berhasil dan URL Supabase Storage dapat dibuka.
- [ ] Placeholder tautan di README, `docs/ERD.md`, `docs/USE_CASE.md`, `docs/API.md` sudah diganti.
- [ ] Link GitHub, Vercel, ERD (Google Docs), Use Case (Google Docs) siap dikumpulkan.
