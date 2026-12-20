'use strict';

/**
 * Skrip data contoh (seed) — npm run db:seed
 *
 * Data dibuat sedemikian rupa agar saat demo semua fitur langsung memiliki
 * isi: 6 pengguna (1 ADMIN + 5 USER), 12 kafe di Yogyakarta beserta koordinat
 * asli, 10 rencana nongkrong dengan status berbeda, 15 peserta, dan 20 ulasan.
 *
 * Seluruh proses berjalan dalam satu transaksi; tabel dikosongkan lebih dulu
 * dengan TRUNCATE ... RESTART IDENTITY CASCADE sehingga id dimulai dari 1.
 */

require('dotenv').config();

const {
  sequelize,
  User,
  Cafe,
  HangoutPlan,
  PlanParticipant,
  Review,
} = require('../models');
const { hashPassword } = require('../utils/security');

const USERS = [
  {
    name: 'Admin Nongskuy',
    email: 'admin@nongskuy.id',
    password: 'Admin123',
    phone: '081200000001',
    role: 'ADMIN',
    bio: 'Pengelola data kafe dan pengguna Nongskuy.',
  },
  {
    name: 'Gardian Athoya Rahman',
    email: 'gardian@nongskuy.id',
    password: 'Gardian123',
    phone: '081200000002',
    role: 'USER',
    bio: 'Mahasiswa UAD, suka kopi dan ngobrol sampai malam.',
  },
  {
    name: 'Sinta Maharani',
    email: 'sinta@nongskuy.id',
    password: 'Sinta123',
    phone: '081200000003',
    role: 'USER',
    bio: 'Sering nongkrong sambil mengerjakan skripsi.',
  },
  {
    name: 'Bagas Prakoso',
    email: 'bagas@nongskuy.id',
    password: 'Bagas123',
    phone: '081200000004',
    role: 'USER',
    bio: 'Pencari wifi cepat dan tempat nongkrong yang tenang.',
  },
  {
    name: 'Nabila Rahmawati',
    email: 'nabila@nongskuy.id',
    password: 'Nabila123',
    phone: '081200000005',
    role: 'USER',
    bio: 'Suka kafe outdoor dan live music akustik.',
  },
  {
    name: 'Rangga Wijaya',
    email: 'rangga@nongskuy.id',
    password: 'Rangga123',
    phone: '081200000006',
    role: 'USER',
    bio: 'Anak Informatika, hobi ngopi sambil diskusi project.',
  },
];

const PHOTO_BASE = 'https://images.unsplash.com';

const CAFES = [
  {
    name: 'Kopi Klotok',
    address: 'Jl. Kaliurang Km 16, Pakem, Sleman, Yogyakarta',
    district: 'Sleman',
    latitude: -7.6466,
    longitude: 110.4166,
    priceRange: 'SEDANG',
    openTime: '07:00',
    closeTime: '22:00',
    facilities: 'Parkir luas,WiFi,Pemandangan sawah,Area outdoor',
    photoUrl: `${PHOTO_BASE}/photo-1559496417-e7f25cb247f3?w=900&q=80`,
    description:
      'Kafe legendaris di jalur Kaliurang dengan pemandangan sawah dan saung bambu. Cocok untuk nongkrong santai sambil menikmati kopi robusta lokal.',
  },
  {
    name: 'Starbucks Malioboro',
    address: 'Jl. Malioboro No. 1, Sosromenduran, Gedong Tengen, Yogyakarta',
    district: 'Kota Yogyakarta',
    latitude: -7.7926,
    longitude: 110.3657,
    priceRange: 'MAHAL',
    openTime: '07:00',
    closeTime: '23:00',
    facilities: 'WiFi,AC,Colokan listrik,Area indoor',
    photoUrl: `${PHOTO_BASE}/photo-1501339847302-ac426a4a7cbb?w=900&q=80`,
    description:
      'Coffee shop jaringan internasional di jantung Malioboro. Tempat favorit mahasiswa untuk bekerja sambil melihat keramaian kota.',
  },
  {
    name: 'Moka Coffee & Eatery',
    address: 'Jl. Jend. Sudirman No. 42, Cokrodiningratan, Jetis, Yogyakarta',
    district: 'Kota Yogyakarta',
    latitude: -7.7874,
    longitude: 110.3712,
    priceRange: 'SEDANG',
    openTime: '08:00',
    closeTime: '22:00',
    facilities: 'WiFi,AC,Mushola,Parkir',
    photoUrl: `${PHOTO_BASE}/photo-1445116572660-236099ec97a0?w=900&q=80`,
    description:
      'Kafe dua lantai dengan area kerja yang nyaman. Menyediakan manual brew dan makanan berat.',
  },
  {
    name: 'Yellow Truck Coffee',
    address: 'Jl. Suryodiningratan No. 8, Mantrijeron, Yogyakarta',
    district: 'Kota Yogyakarta',
    latitude: -7.8081,
    longitude: 110.3648,
    priceRange: 'MURAH',
    openTime: '09:00',
    closeTime: '23:00',
    facilities: 'WiFi,Area outdoor,Colokan listrik',
    photoUrl: `${PHOTO_BASE}/photo-1554118811-1e0d58224f24?w=900&q=80`,
    description:
      'Kopi murah dengan tempat duduk kayu dan suasana kekeluargaan. Ramai dikunjungi mahasiswa pada malam hari.',
  },
  {
    name: 'Paperplane Coffee Roastery',
    address: 'Jl. Suryodiningratan No. 74, Mantrijeron, Yogyakarta',
    district: 'Kota Yogyakarta',
    latitude: -7.8091,
    longitude: 110.3609,
    priceRange: 'SEDANG',
    openTime: '08:00',
    closeTime: '22:00',
    facilities: 'WiFi,Roastery,Area outdoor',
    photoUrl: `${PHOTO_BASE}/photo-1495474472287-4d71bcdd2085?w=900&q=80`,
    description:
      'Micro roastery dengan pilihan single origin Nusantara. Baristanya suka menjelaskan profil rasa kopi.',
  },
  {
    name: 'Loko Coffee & Kitchen',
    address: 'Jl. Sutomo No. 16, Kotabaru, Gondokusuman, Yogyakarta',
    district: 'Kota Yogyakarta',
    latitude: -7.7868,
    longitude: 110.3745,
    priceRange: 'SEDANG',
    openTime: '10:00',
    closeTime: '23:00',
    facilities: 'WiFi,AC,Live music,Parkir',
    photoUrl: `${PHOTO_BASE}/photo-1517248135467-4c7edcad34c4?w=900&q=80`,
    description:
      'Kafe bergaya industrial dengan panggung akustik kecil. Sering mengadakan open mic setiap akhir pekan.',
  },
  {
    name: 'Tempo Coffee & Eatery',
    address: 'Jl. Prawirotaman No. 12, Brontokusuman, Mergangsan, Yogyakarta',
    district: 'Kota Yogyakarta',
    latitude: -7.8086,
    longitude: 110.3742,
    priceRange: 'SEDANG',
    openTime: '07:00',
    closeTime: '22:00',
    facilities: 'WiFi,AC,Area outdoor,Colokan listrik',
    photoUrl: `${PHOTO_BASE}/photo-1521017432531-fbd92d768814?w=900&q=80`,
    description:
      'Kafe di kawasan Prawirotaman yang populer untuk sarapan dan brunch. Suasana tenang dengan banyak meja besar.',
  },
  {
    name: 'Kopi Jos',
    address: 'Jl. Beskalan No. 8, Ngupasan, Gondomanan, Yogyakarta',
    district: 'Kota Yogyakarta',
    latitude: -7.7927,
    longitude: 110.3646,
    priceRange: 'MURAH',
    openTime: '06:00',
    closeTime: '20:00',
    facilities: 'Area outdoor,Parkir motor',
    photoUrl: `${PHOTO_BASE}/photo-1453614512568-c4024d13c247?w=900&q=80`,
    description:
      'Kopi angkringan khas Yogyakarta dengan gula batu. Tempat nongkrong murah meriah di pusat kota.',
  },
  {
    name: 'Asmara Coffee House',
    address: 'Jl. Gajah Mada No. 27, Purwokinanti, Pakualaman, Yogyakarta',
    district: 'Kota Yogyakarta',
    latitude: -7.7897,
    longitude: 110.3679,
    priceRange: 'MURAH',
    openTime: '08:00',
    closeTime: '23:00',
    facilities: 'WiFi,Area outdoor,Colokan listrik',
    photoUrl: `${PHOTO_BASE}/photo-1559925393-8be0ec4767c8?w=900&q=80`,
    description:
      'Kafe sederhana dengan harga bersahabat dan jam buka panjang, cocok untuk diskusi kelompok.',
  },
  {
    name: 'Ruang Seduh Kopi',
    address: 'Jl. Magelang Km 5, Sinduadi, Mlati, Sleman, Yogyakarta',
    district: 'Sleman',
    latitude: -7.7749,
    longitude: 110.3652,
    priceRange: 'SEDANG',
    openTime: '09:00',
    closeTime: '22:00',
    facilities: 'WiFi,AC,Area kerja,Colokan listrik',
    photoUrl: `${PHOTO_BASE}/photo-1509042239860-f550ce710b93?w=900&q=80`,
    description:
      'Kedai kopi dengan meja kerja tinggi dan pencahayaan terang. Favorit pekerja remote di Sleman.',
  },
  {
    name: 'Cafe Bumi Kaliurang',
    address: 'Jl. Kaliurang Km 5, Sinduadi, Mlati, Sleman, Yogyakarta',
    district: 'Sleman',
    latitude: -7.75,
    longitude: 110.39,
    priceRange: 'SEDANG',
    openTime: '10:00',
    closeTime: '22:00',
    facilities: 'WiFi,Area outdoor,Pemandangan gunung,Parkir luas',
    photoUrl: `${PHOTO_BASE}/photo-1525610553991-2bede1a236e2?w=900&q=80`,
    description:
      'Kafe dengan taman luas dan pemandangan Gunung Merapi saat cuaca cerah. Sering dipakai acara komunitas.',
  },
  {
    name: 'Kopi Kembang',
    address: 'Jl. Bantul No. 55, Gedongkiwo, Mantrijeron, Yogyakarta',
    district: 'Bantul',
    latitude: -7.8155,
    longitude: 110.3633,
    priceRange: 'MURAH',
    openTime: '11:00',
    closeTime: '23:00',
    facilities: 'WiFi,Area outdoor,Parkir',
    photoUrl: `${PHOTO_BASE}/photo-1600093463592-8e36ae95ef56?w=900&q=80`,
    description:
      'Kedai kopi malam dengan penerangan hangat dan musik akustik. Ramai setelah jam kuliah selesai.',
  },
];

/** Rencana dibuat relatif terhadap waktu seed agar selalu terlihat mendatang. */
const PLAN_TEMPLATES = [
  {
    title: 'Nongkrong santai sambil review UI project',
    description:
      'Saya sedang mengerjakan project mobile dan butuh teman diskusi sekaligus cari suasana baru. Boleh bawa laptop, kita bahas desain aplikasi bareng.',
    host: 'gardian@nongskuy.id',
    cafe: 'Moka Coffee & Eatery',
    offsetHours: 26,
    maxParticipants: 4,
    status: 'OPEN',
    genderPreference: 'ANY',
  },
  {
    title: 'Cari teman ngopi pagi di Kopi Jos',
    description:
      'Sarapan kopi gula batu lalu jalan-jalan ke Malioboro. Saya orangnya ramah dan suka cerita ringan.',
    host: 'sinta@nongskuy.id',
    cafe: 'Kopi Jos',
    offsetHours: 14,
    maxParticipants: 3,
    status: 'OPEN',
    genderPreference: 'ANY',
  },
  {
    title: 'Diskusi komunitas mobile dev Yogyakarta',
    description:
      'Open discussion soal Jetpack Compose dan REST API. Semua level boleh ikut, yang penting mau berbagi pengalaman.',
    host: 'rangga@nongskuy.id',
    cafe: 'Ruang Seduh Kopi',
    offsetHours: 50,
    maxParticipants: 6,
    status: 'OPEN',
    genderPreference: 'ANY',
  },
  {
    title: 'Akustik malam di Loko Coffee',
    description:
      'Ada open mic akustik, saya cari teman nonton bareng. Pesan tempat dulu supaya tidak kehabisan.',
    host: 'nabila@nongskuy.id',
    cafe: 'Loko Coffee & Kitchen',
    offsetHours: 60,
    maxParticipants: 5,
    status: 'OPEN',
    genderPreference: 'ANY',
  },
  {
    title: 'Nugas bareng di Yellow Truck',
    description:
      'Deadline tugas akhir minggu depan. Saya butuh teman nugas yang bisa fokus, nanti sambil makan malam.',
    host: 'bagas@nongskuy.id',
    cafe: 'Yellow Truck Coffee',
    offsetHours: 8,
    maxParticipants: 4,
    status: 'FULL',
    genderPreference: 'ANY',
  },
  {
    title: 'Brunch bareng di Tempo Prawirotaman',
    description:
      'Sarapan agak siang lalu lanjut jalan ke Prawirotaman. Suasana kafe cukup tenang untuk ngobrol lama.',
    host: 'sinta@nongskuy.id',
    cafe: 'Tempo Coffee & Eatery',
    offsetHours: 34,
    maxParticipants: 3,
    status: 'OPEN',
    genderPreference: 'WANITA',
  },
  {
    title: 'Cari teman manual brew di Paperplane',
    description:
      'Saya ingin mencoba single origin baru. Suka ngobrol soal proses roasting dan rasa kopi.',
    host: 'gardian@nongskuy.id',
    cafe: 'Paperplane Coffee Roastery',
    offsetHours: 44,
    maxParticipants: 3,
    status: 'OPEN',
    genderPreference: 'ANY',
  },
  {
    title: 'Nongkrong sore lihat Merapi dari Cafe Bumi',
    description:
      'Tempatnya luas dan adem. Cocok untuk yang butuh healing sebentar dari tugas kampus.',
    host: 'nabila@nongskuy.id',
    cafe: 'Cafe Bumi Kaliurang',
    offsetHours: 20,
    maxParticipants: 8,
    status: 'OPEN',
    genderPreference: 'ANY',
  },
  {
    title: 'Foto-foto dan ngopi di Kopi Klotok',
    description:
      'Mau hunting foto di saung sawah. Kalau ada yang punya kamera, boleh banget bawa.',
    host: 'rangga@nongskuy.id',
    cafe: 'Kopi Klotok',
    offsetHours: 72,
    maxParticipants: 5,
    status: 'OPEN',
    genderPreference: 'ANY',
  },
  {
    title: 'Ngobrol santai di Kopi Kembang',
    description:
      'Rencana minggu lalu sudah selesai dan seru. Ini arsip rencana sebagai contoh status selesai.',
    host: 'bagas@nongskuy.id',
    cafe: 'Kopi Kembang',
    offsetHours: -72,
    maxParticipants: 4,
    status: 'COMPLETED',
    genderPreference: 'ANY',
  },
];

const PARTICIPANTS = [
  { plan: 'Nongkrong santai sambil review UI project', user: 'sinta@nongskuy.id', status: 'APPROVED', note: 'Boleh ikut, saya juga sedang belajar Compose.' },
  { plan: 'Nongkrong santai sambil review UI project', user: 'rangga@nongskuy.id', status: 'APPROVED', note: 'Saya bawa laptop juga ya.' },
  { plan: 'Nongkrong santai sambil review UI project', user: 'bagas@nongskuy.id', status: 'PENDING', note: 'Izin join kalau masih ada tempat.' },
  { plan: 'Cari teman ngopi pagi di Kopi Jos', user: 'nabila@nongskuy.id', status: 'APPROVED', note: 'Saya suka kopi gula batu.' },
  { plan: 'Diskusi komunitas mobile dev Yogyakarta', user: 'gardian@nongskuy.id', status: 'APPROVED', note: 'Tertarik bahas REST API.' },
  { plan: 'Diskusi komunitas mobile dev Yogyakarta', user: 'sinta@nongskuy.id', status: 'APPROVED', note: 'Ikut belajar.' },
  { plan: 'Diskusi komunitas mobile dev Yogyakarta', user: 'bagas@nongskuy.id', status: 'PENDING', note: 'Boleh ikut dari awal?' },
  { plan: 'Akustik malam di Loko Coffee', user: 'gardian@nongskuy.id', status: 'APPROVED', note: 'Saya suka musik akustik.' },
  { plan: 'Akustik malam di Loko Coffee', user: 'sinta@nongskuy.id', status: 'APPROVED', note: 'Ikut dong.' },
  { plan: 'Akustik malam di Loko Coffee', user: 'rangga@nongskuy.id', status: 'APPROVED', note: 'Bawa gitar boleh?' },
  { plan: 'Nugas bareng di Yellow Truck', user: 'gardian@nongskuy.id', status: 'APPROVED', note: 'Butuh tempat nugas.' },
  { plan: 'Nugas bareng di Yellow Truck', user: 'sinta@nongskuy.id', status: 'APPROVED', note: 'Ikut nugas.' },
  { plan: 'Nugas bareng di Yellow Truck', user: 'nabila@nongskuy.id', status: 'APPROVED', note: 'Ikut ya.' },
  { plan: 'Ngobrol santai di Kopi Kembang', user: 'gardian@nongskuy.id', status: 'APPROVED', note: 'Seru kemarin.' },
  { plan: 'Ngobrol santai di Kopi Kembang', user: 'sinta@nongskuy.id', status: 'APPROVED', note: 'Mau lagi lain kali.' },
];

const REVIEWS = [
  { cafe: 'Kopi Klotok', user: 'gardian@nongskuy.id', rating: 5, comment: 'Suasana sawahnya luar biasa, kopinya mantap. Tempatnya luas jadi tidak berisik.' },
  { cafe: 'Kopi Klotok', user: 'nabila@nongskuy.id', rating: 4, comment: 'Pemandangan bagus, tapi agak jauh dari kota. Parkirnya luas.' },
  { cafe: 'Starbucks Malioboro', user: 'sinta@nongskuy.id', rating: 4, comment: 'Nyaman untuk kerja, colokan banyak. Harga memang premium.' },
  { cafe: 'Starbucks Malioboro', user: 'rangga@nongskuy.id', rating: 3, comment: 'Ramai sekali saat akhir pekan, susah cari tempat duduk.' },
  { cafe: 'Moka Coffee & Eatery', user: 'gardian@nongskuy.id', rating: 5, comment: 'Manual brew-nya konsisten dan meja kerjanya nyaman.' },
  { cafe: 'Moka Coffee & Eatery', user: 'bagas@nongskuy.id', rating: 4, comment: 'WiFi cepat, cocok untuk nugas seharian.' },
  { cafe: 'Yellow Truck Coffee', user: 'bagas@nongskuy.id', rating: 5, comment: 'Murah, enak, dan buka sampai malam. Andalan mahasiswa.' },
  { cafe: 'Yellow Truck Coffee', user: 'sinta@nongskuy.id', rating: 4, comment: 'Tempatnya sederhana tapi suasananya hangat.' },
  { cafe: 'Paperplane Coffee Roastery', user: 'gardian@nongskuy.id', rating: 5, comment: 'Baristanya ramah menjelaskan profil rasa. Single origin-nya juara.' },
  { cafe: 'Loko Coffee & Kitchen', user: 'nabila@nongskuy.id', rating: 4, comment: 'Live music akustiknya seru, makanannya juga enak.' },
  { cafe: 'Loko Coffee & Kitchen', user: 'rangga@nongskuy.id', rating: 4, comment: 'Cocok untuk ngobrol lama, pelayanannya cepat.' },
  { cafe: 'Tempo Coffee & Eatery', user: 'sinta@nongskuy.id', rating: 5, comment: 'Brunch-nya enak, tempatnya tenang untuk diskusi.' },
  { cafe: 'Kopi Jos', user: 'nabila@nongskuy.id', rating: 4, comment: 'Kopi gula batu khas Jogja, murah dan cepat.' },
  { cafe: 'Asmara Coffee House', user: 'bagas@nongskuy.id', rating: 3, comment: 'Harga bersahabat, tapi tempatnya agak sempit saat ramai.' },
  { cafe: 'Ruang Seduh Kopi', user: 'rangga@nongskuy.id', rating: 5, comment: 'Paling nyaman untuk kerja remote di Sleman.' },
  { cafe: 'Ruang Seduh Kopi', user: 'gardian@nongskuy.id', rating: 4, comment: 'Pencahayaan terang dan colokan banyak.' },
  { cafe: 'Cafe Bumi Kaliurang', user: 'nabila@nongskuy.id', rating: 5, comment: 'Taman luas, bisa lihat Merapi saat cerah.' },
  { cafe: 'Kopi Kembang', user: 'bagas@nongskuy.id', rating: 4, comment: 'Enak untuk nongkrong malam, musiknya tidak terlalu keras.' },
  { cafe: 'Kopi Kembang', user: 'gardian@nongskuy.id', rating: 4, comment: 'Suasana hangat dan harga masuk akal.' },
  { cafe: 'Tempo Coffee & Eatery', user: 'rangga@nongskuy.id', rating: 4, comment: 'Meja besarnya pas untuk kerja kelompok.' },
];

async function seed() {
  let counts;

  await sequelize.transaction(async (transaction) => {
    await sequelize.query(
      'TRUNCATE reviews, plan_participants, hangout_plans, cafes, refresh_tokens, users RESTART IDENTITY CASCADE',
      { transaction },
    );

    // ---------- users ----------
    const userIdByEmail = new Map();
    for (const user of USERS) {
      const row = await User.create(
        {
          name: user.name,
          email: user.email,
          passwordHash: await hashPassword(user.password),
          phone: user.phone,
          bio: user.bio,
          role: user.role,
        },
        { transaction },
      );
      userIdByEmail.set(user.email, Number(row.id));
    }

    // ---------- cafes ----------
    const adminId = userIdByEmail.get('admin@nongskuy.id');
    const cafeIdByName = new Map();
    for (const cafe of CAFES) {
      const row = await Cafe.create(
        {
          name: cafe.name,
          address: cafe.address,
          district: cafe.district,
          latitude: cafe.latitude,
          longitude: cafe.longitude,
          priceRange: cafe.priceRange,
          openTime: cafe.openTime,
          closeTime: cafe.closeTime,
          facilities: cafe.facilities,
          description: cafe.description,
          photoUrl: cafe.photoUrl,
          createdBy: adminId,
        },
        { transaction },
      );
      cafeIdByName.set(cafe.name, Number(row.id));
    }

    // ---------- hangout plans ----------
    const now = Date.now();
    const planIdByTitle = new Map();
    for (const plan of PLAN_TEMPLATES) {
      const row = await HangoutPlan.create(
        {
          title: plan.title,
          description: plan.description,
          hostId: userIdByEmail.get(plan.host),
          cafeId: cafeIdByName.get(plan.cafe),
          scheduledAt: new Date(now + plan.offsetHours * 60 * 60 * 1000),
          maxParticipants: plan.maxParticipants,
          status: plan.status,
          genderPreference: plan.genderPreference,
        },
        { transaction },
      );
      planIdByTitle.set(plan.title, Number(row.id));
    }

    // ---------- participants ----------
    for (const participant of PARTICIPANTS) {
      await PlanParticipant.create(
        {
          planId: planIdByTitle.get(participant.plan),
          userId: userIdByEmail.get(participant.user),
          status: participant.status,
          note: participant.note,
        },
        { transaction },
      );
    }

    // ---------- reviews ----------
    for (const review of REVIEWS) {
      await Review.create(
        {
          cafeId: cafeIdByName.get(review.cafe),
          userId: userIdByEmail.get(review.user),
          rating: review.rating,
          comment: review.comment,
        },
        { transaction },
      );
    }

    // ---------- sinkronisasi rating kafe dari tabel reviews ----------
    await sequelize.query(
      `UPDATE cafes c
       SET rating_avg = COALESCE(agg.avg_rating, 0),
           rating_count = COALESCE(agg.total, 0)
       FROM (
         SELECT cafe_id, ROUND(AVG(rating)::numeric, 2) AS avg_rating, COUNT(*)::int AS total
         FROM reviews
         GROUP BY cafe_id
       ) agg
       WHERE agg.cafe_id = c.id`,
      { transaction },
    );

    // ---------- ringkasan jumlah baris ----------
    const [rows] = await sequelize.query(
      `SELECT
         (SELECT COUNT(*)::int FROM users) AS users,
         (SELECT COUNT(*)::int FROM cafes) AS cafes,
         (SELECT COUNT(*)::int FROM hangout_plans) AS plans,
         (SELECT COUNT(*)::int FROM plan_participants) AS participants,
         (SELECT COUNT(*)::int FROM reviews) AS reviews`,
      { transaction },
    );
    counts = rows[0];
  });

  console.log(
    `[seed] ${counts.users} pengguna, ${counts.cafes} kafe, ${counts.plans} rencana, ` +
      `${counts.participants} peserta, ${counts.reviews} ulasan berhasil dimasukkan.`,
  );
  console.log('[seed] akun demo:');
  console.log('       admin    -> admin@nongskuy.id / Admin123');
  console.log('       pengguna -> gardian@nongskuy.id / Gardian123');
  console.log('       pengguna -> sinta@nongskuy.id / Sinta123');
  console.log('       pengguna -> bagas@nongskuy.id / Bagas123');
  console.log('       pengguna -> nabila@nongskuy.id / Nabila123');
  console.log('       pengguna -> rangga@nongskuy.id / Rangga123');
}

seed()
  .then(async () => {
    await sequelize.close();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error('[seed] gagal:', error.message);
    try {
      await sequelize.close();
    } catch (_) {
      // abaikan
    }
    process.exit(1);
  });
