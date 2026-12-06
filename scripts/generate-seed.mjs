// Generator data dummy tambahan untuk KMS Desa Digital.
// Jalankan: node scripts/generate-seed.mjs
// Output: src/data/seed-extra.ts. Deterministik, aman dijalankan ulang.
// Semua nama, email, dan lokasi bersifat fiktif.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'src', 'data', 'seed-extra.ts');
const q = (value) => JSON.stringify(value);

const innovatorNames = [
  'Rina Kartika', 'Fajar Nugroho', 'Dewi Anggraini', 'Arif Prasetyo', 'Nurul Hidayah',
  'Bambang Suryanto', 'Siti Maemunah', 'Eko Purwanto', 'Lia Damayanti', 'Hendra Wijaya',
  'Maya Rosalina', 'Agus Setiawan', 'Tuti Handayani', 'Rizky Ananda', 'Wulan Septiani',
];

const organizations = [
  'Tani Digital Nusantara', 'Sagara Inovasi Desa', 'Kelompok Tani Mandiri', 'Bumdes Maju Bersama',
  'Komunitas Teknologi Sumber', 'Lembaga Pemberdayaan Desa', 'Koperasi Tani Sejahtera',
  'Yayasan Desa Cerdas', 'Forum Inovasi Lokal', 'Balai Latihan Kerja Nusantara',
  'Sekolah Menengah Kejuruan Tani', 'Pusat Kajian Agrikultur', 'Asosiasi Petani Milenial',
  'Kelompok Wanita Tani Mandiri', 'Unit Usaha Desa Digital',
];

const villageSeed = [
  ['Desa Cibeureum', 'Jawa Barat', 'Kab. Sukabumi', 'Kec. Cibadak', ['pertanian', 'sayuran'], ['internet desa', 'jalan tani'], 'Desa dataran menengah dengan kebun sayur dan koperasi pemasaran hasil tani.'],
  ['Desa Margamulya', 'Jawa Tengah', 'Kab. Cilacap', 'Kec. Kroya', ['pertanian', 'perikanan'], ['embung', 'pasar desa'], 'Sentra padi dan tambak ikan dengan jaringan irigasi desa.'],
  ['Desa Sumberrejo', 'Jawa Timur', 'Kab. Bojonegoro', 'Kec. Kapas', ['kebun jarak', 'peternakan'], ['jalan tani', 'internet desa'], 'Wilayah pertanian dengan kebun jarak dan ternak sapi kelompok.'],
  ['Desa Tanjungharapan', 'Sumatera Utara', 'Kab. Simalungun', 'Kec. Raya Kahean', ['perkebunan', 'kopi'], ['jalan desa', 'pasar desa'], 'Perkebunan kopi rakyat dengan koperasi pengolahan biji kopi.'],
  ['Desa Srinadi', 'Bali', 'Kab. Klungkung', 'Kec. Nusa Penida', ['pariwisata desa', 'UMKM'], ['internet desa', 'dermaga'], 'Desa pulau kecil dengan wisata snorkeling dan pengrajin kain tenun.'],
  ['Desa Batu Raya', 'Nusa Tenggara Barat', 'Kab. Lombok Barat', 'Kec. Gerung', ['pertanian', 'wisata desa'], ['embung', 'jalan tani'], 'Desa pertanian di kaki gunung dengan ketersediaan air bersih terbatas.'],
  ['Desa Waibakul', 'Nusa Tenggara Timur', 'Kab. Kupang', 'Kec. Waibakul', ['peternakan', 'jagung'], ['pasar desa', 'sumur bor'], 'Sentra jagung dan ternak kambing dengan pasar mingguan.'],
  ['Desa Sidorukun', 'Kalimantan Barat', 'Kab. Sanggau', 'Kec. Tayan Hilir', ['pertanian', 'perkebunan'], ['jalan tani', 'internet desa'], 'Kawasan sawah dan kebun karet dengan akses transportasi sungai.'],
  ['Desa Tanjung Batu', 'Sulawesi Selatan', 'Kab. Bone', 'Kec. Tanete Riattang', ['perikanan', 'UMKM'], ['pelabuhan kecil', 'pasar desa'], 'Desa pesisir dengan nelayan dan usaha pengolahan hasil laut.'],
  ['Desa Kebonagung', 'Jawa Tengah', 'Kab. Semarang', 'Kec. Ambarawa', ['apel', 'pariwisata desa'], ['internet desa', 'jalan tani'], 'Kebun apel rakyat dan wisata petik buah.'],
  ['Desa Pujon Kidul', 'Jawa Timur', 'Kab. Malang', 'Kec. Pujon', ['susu', 'peternakan'], ['jalan tani', 'koperasi'], 'Peternakan sapi perah dengan koperasi susu dan wisata peternakan.'],
  ['Desa Cikalong', 'Jawa Barat', 'Kab. Tasikmalaya', 'Kec. Cikalong', ['anyaman', 'UMKM'], ['pasar desa', 'internet desa'], 'Sentra anyaman bambu dan industri rumah tangga.'],
  ['Desa Air Hitam', 'Lampung', 'Kab. Lampung Timur', 'Kec. Jabung', ['cengkeh', 'kopi'], ['jalan tani', 'embung'], 'Kebun cengkeh dan kopi dengan sistem irigasi tradisional.'],
  ['Desa Malaka', 'Nusa Tenggara Timur', 'Kab. Malaka', 'Kec. Kakor', ['jagung', 'tenun'], ['pasar desa', 'sumur bor'], 'Desa pegunungan dengan budaya tenun dan ladang jagung.'],
  ['Desa Samarinda Ilir', 'Kalimantan Timur', 'Kota Samarinda', 'Kec. Samarinda Ilir', ['perdagangan', 'UMKM'], ['internet desa', 'pasar desa'], 'Kawasan pinggiran kota dengan UMKM dan pasar tradisional.'],
];

const ideas = [
  ['Sensor Tanam Pintar', 'Sensor kelembapan dan suhu untuk jadwal tanam padi.', 'smart-farming'],
  ['Drone Pemantau Lahan', 'Pemetaan lahan dan deteksi hama memakai drone ringan.', 'smart-farming'],
  ['Pupuk Dosis Tepat', 'Kalkulator dosis pupuk berdasarkan hasil uji tanah.', 'smart-farming'],
  ['Kandang Ayam Digital', 'Pencatatan pakan dan suhu kandang ayam broiler.', 'smart-farming'],
  ['Penyiram Sawah Otomatis', 'Katup irigasi otomatis dengan jadwal berbasis cuaca.', 'smart-farming'],
  ['Panen Tepat Waktu', 'Pengingat panen dan pencatatan hasil per petak sawah.', 'smart-farming'],
  ['Pasar Tani Online', 'Katalog sayur petani dengan pemesanan lewat WhatsApp.', 'agri-food-ecommerce'],
  ['Cold Storage Bersama', 'Penyimpanan dingin hasil panen dengan pencatatan suhu.', 'agri-food-ecommerce'],
  ['Timbangan Digital Koperasi', 'Timbangan terhubung aplikasi untuk transaksi gabah.', 'agri-food-ecommerce'],
  ['Kurir Desa Terjadwal', 'Jadwal pengiriman hasil tani ke pasar kota.', 'agri-food-ecommerce'],
  ['Harga Tani Terbuka', 'Panel harga komoditas harian untuk petani dan pembeli.', 'agri-food-ecommerce'],
  ['Voucher Panen Lokal', 'Kupon belanja hasil tani untuk warga desa.', 'agri-food-ecommerce'],
  ['Surat Digital Warga', 'Formulir surat keterangan dengan nomor otomatis.', 'e-government'],
  ['Arsip Desa Elektronik', 'Arsip dokumen desa dengan pencarian berbasis tag.', 'e-government'],
  ['Antrian Balai Online', 'Antrean layanan desa lewat kode QR.', 'e-government'],
  ['Pajak Bumi Bangunan Digital', 'Pencatatan dan pengingat pajak bumi dan bangunan desa.', 'e-government'],
  ['Musyawarah Digital', 'Pendokumentasian hasil musyawarah dan tindak lanjutnya.', 'e-government'],
  ['Lapor Warga', 'Kanal laporan warga dengan status tindak lanjut.', 'e-government'],
  ['Peta Wisata Desa', 'Peta digital titik wisata, kuliner, dan homestay.', 'e-tourism'],
  ['Tur Virtual Homestay', 'Foto panorama kamar homestay dan fasilitasnya.', 'e-tourism'],
  ['Paket Wisata Keluarga', 'Paket perjalanan singkat dengan pemesanan sederhana.', 'e-tourism'],
  ['Cerita Rakyat Audio', 'Audio cerita lokal di setiap titik wisata.', 'e-tourism'],
  ['Kartu Pos Digital', 'Kartu pos elektronik dengan foto desa.', 'e-tourism'],
  ['Kalender Event Desa', 'Kalender acara budaya dan hari pasar.', 'e-tourism'],
  ['Kas Desa Terbuka', 'Dashboard realisasi anggaran desa yang bisa dilihat warga.', 'financial-services'],
  ['Simpan Pinjam Digital', 'Pencatatan simpan pinjam koperasi dengan angsuran otomatis.', 'financial-services'],
  ['Tabungan Anak Sekolah', 'Tabungan bertema untuk biaya pendidikan anak.', 'financial-services'],
  ['QRIS Warung Desa', 'Pembayaran kode QR untuk warung dan kios desa.', 'financial-services'],
  ['Laporan APBDes Ringkas', 'Ringkasan anggaran pendapatan dan belanja desa tiap bulan.', 'financial-services'],
  ['Dana Desa Terlacak', 'Penelusuran penggunaan dana desa per kegiatan.', 'financial-services'],
  ['Satu Data Warga', 'Basis data kependudukan dengan deduplikasi nomor induk kependudukan.', 'information-system'],
  ['Data Bantuan Sosial', 'Pendataan penerima bantuan dengan verifikasi ganda.', 'information-system'],
  ['Peta Infrastruktur Desa', 'Inventaris jalan, jembatan, dan fasilitas umum.', 'information-system'],
  ['Sistem Informasi Sekolah', 'Data siswa, absensi, dan rapor digital.', 'information-system'],
  ['Posyandu Digital Desa', 'Rekam tumbuh kembang balita dan jadwal imunisasi.', 'information-system'],
  ['Pusat Data Desa', 'Gabungan data desa dalam satu dashboard singkat.', 'information-system'],
  ['PLTS Atap Sekolah', 'Paket surya untuk listrik sekolah dan penerangan jalan.', 'local-infrastructure'],
  ['Lampu Jalan Surya', 'Lampu jalan tenaga surya dengan sensor gerak.', 'local-infrastructure'],
  ['Embung Pintar', 'Monitoring level air embung dan peringatan dini.', 'local-infrastructure'],
  ['Jembatan Limbah Plastik', 'Pemanfaatan limbah plastik untuk material jembatan ringan.', 'local-infrastructure'],
  ['Air Bersih Desa', 'Pantau kualitas air dan jadwal perawatan sumur.', 'local-infrastructure'],
  ['Jalan Tani Tangguh', 'Prioritas perbaikan jalan tani berbasis data keluhan.', 'local-infrastructure'],
  ['Pengelolaan Air Bersama', 'Aturan pembagian air irigasi dengan jadwal transparan.', 'resource-management'],
  ['Hutan Desa Digital', 'Pemetaan zona hutan dan hasil hutan bukan kayu.', 'resource-management'],
  ['Bank Sampah Desa', 'Poin tukar sampah anorganik dengan belanja BUMDes.', 'resource-management'],
  ['Kompost Daur Tani', 'Pengolahan limbah tanaman jadi kompos dengan pencatatan.', 'resource-management'],
  ['Pantai Bersih', 'Jadwal kebersihan pantai dan laporan sampah.', 'resource-management'],
  ['Ikan Kolam Terpantau', 'Sensor suhu dan keasaman kolam ikan dengan peringatan dini.', 'resource-management'],
  ['BUMDes Kasir', 'Aplikasi kasir dan stok untuk gerai BUMDes.', 'community-economic'],
  ['Pelatihan UMKM Digital', 'Modul pelatihan dagang online untuk warga.', 'community-economic'],
  ['Koperasi Simpan Online', 'Pencatatan simpanan dan dividen anggota koperasi.', 'community-economic'],
  ['Produk Desa Bermerk', 'Label dan kemasan bersama untuk produk lokal.', 'community-economic'],
  ['Pameran Produk Desa', 'Katalog produk UMKM untuk pameran kabupaten.', 'community-economic'],
  ['Pekerjaan Musiman', 'Papan info lowongan musiman di sekitar desa.', 'community-economic'],
  ['Posyandu Antri Digital', 'Antrean posyandu lewat WhatsApp dan catatan kartu menuju sehat digital.', 'social-service'],
  ['Sekolah Literasi Digital', 'Kelas singkat penggunaan ponsel dan internet aman.', 'social-service'],
  ['Bantuan Sosial Tepat', 'Verifikasi penerima bantuan dengan data warga.', 'social-service'],
  ['Kesehatan Ibu Desa', 'Pengingat pemeriksaan kehamilan dan posyandu.', 'social-service'],
  ['Buku Warung Digital', 'Pencatatan penjualan warung dengan laporan harian.', 'social-service'],
  ['Rumah Belajar Desa', 'Perpustakaan kecil dengan katalog buku digital.', 'social-service'],
];

const categoryTemplates = {
  'smart-farming': {
    problem: 'Petani masih menentukan jadwal tanam dan dosis pupuk secara perkiraan.',
    solution: 'Sensor dan kalkulator memberi rekomendasi jadwal serta dosis yang dapat dicatat.',
    benefits: 'Penggunaan air dan pupuk lebih hemat, hasil panen lebih mudah diprediksi.',
    implementation: 'Pasang alat di satu petak contoh, kalibrasi selama seminggu, latih dua petani operator.',
    technology: 'Sensor kelembapan, mikrokontroler, aplikasi Android, notifikasi singkat.',
    requirements: 'Sinyal seluler minimal 3G, sumber listrik surya, dan satu operator petak.',
    cost: 'Rp 4-9 juta per hektar',
    impact: 'Menghemat air irigasi dan mengurangi kegagalan panen pada musim kemarau.',
  },
  'agri-food-ecommerce': {
    problem: 'Hasil tani dijual lewat perantara sehingga harga di tingkat petani rendah.',
    solution: 'Katalog dan pencatatan transaksi menghubungkan petani dengan pembeli langsung.',
    benefits: 'Harga jual lebih transparan dan pembayaran tercatat rapi.',
    implementation: 'Daftarkan sepuluh petani, unggah foto produk, uji pemesanan dan pengiriman.',
    technology: 'Aplikasi web, WhatsApp Business, timbangan digital, kode QR.',
    requirements: 'Satu admin koperasi, koneksi internet, dan daftar harga yang diperbarui harian.',
    cost: 'Rp 3-6 juta untuk peralatan awal',
    impact: 'Margin petani naik dan transaksi koperasi dapat ditelusuri.',
  },
  'e-government': {
    problem: 'Warga masih mengisi surat dan arsip desa dengan kertas yang mudah tercecer.',
    solution: 'Formulir digital dan nomor otomatis merapikan administrasi desa.',
    benefits: 'Waktu pengurusan surat lebih singkat dan arsip lebih mudah dicari.',
    implementation: 'Siapkan templat surat, tentukan pejabat penandatangan, latih tiga perangkat desa.',
    technology: 'Formulir web, tanda tangan elektronik, penyimpanan berkas, kode QR.',
    requirements: 'Komputer balai, internet stabil, dan kebijakan nomor surat desa.',
    cost: 'Rp 2-5 juta per tahun',
    impact: 'Layanan balai lebih cepat dan riwayat surat tetap tersedia.',
  },
  'e-tourism': {
    problem: 'Wisatawan sulit menemukan titik wisata dan homestay yang tersebar.',
    solution: 'Peta digital dan paket wisata menyatukan informasi desa di satu tempat.',
    benefits: 'Wisatawan lebih lama tinggal dan warga mendapat penghasilan tambahan.',
    implementation: 'Petakan dua puluh titik, rekam cerita warga, cetak papan kode QR.',
    technology: 'Peta web, kode QR, audio lokal, formulir pemesanan.',
    requirements: 'Pokdarwis aktif, foto lokasi, dan daftar homestay yang bersedia bergabung.',
    cost: 'Rp 2-4 juta untuk papan dan konten',
    impact: 'Kunjungan wisata naik dan paket homestay lebih mudah dipesan.',
  },
  'financial-services': {
    problem: 'Warga sulit memantau kas desa dan arus simpan pinjam koperasi.',
    solution: 'Dashboard dan pencatatan digital membuka ringkasan keuangan yang bisa dicek warga.',
    benefits: 'Kepercayaan warga naik dan laporan keuangan lebih cepat dibuat.',
    implementation: 'Input transaksi contoh, tetapkan dua persetujuan, uji laporan bulanan.',
    technology: 'Dashboard web, kode QR pembayaran, ekspor laporan.',
    requirements: 'Bendahara dan satu approver, laptop, serta aturan akses tulis.',
    cost: 'Rp 2-4 juta untuk peralatan',
    impact: 'Laporan keuangan desa tersedia lebih cepat dan lebih mudah diaudit.',
  },
  'information-system': {
    problem: 'Data warga dan bantuan tersimpan di banyak berkas yang tidak sinkron.',
    solution: 'Satu basis data dengan validasi ganda menyatukan informasi desa.',
    benefits: 'Data ganda turun dan penyaluran bantuan lebih tepat.',
    implementation: 'Lakukan sensus ulang dua minggu, verifikasi berkas, latih lima kader dusun.',
    technology: 'Aplikasi web, validasi nomor induk kependudukan, dashboard ringkas.',
    requirements: 'Kader dusun dengan ponsel, daftar warga, dan aturan akses data.',
    cost: 'Rp 3-7 juta untuk pendataan awal',
    impact: 'Data warga lebih akurat dan bantuan sampai ke penerima yang tepat.',
  },
  'local-infrastructure': {
    problem: 'Fasilitas desa bergantung pada listrik dan jalan yang perawatannya lambat.',
    solution: 'Peralatan surya dan pemantauan sederhana mengurangi biaya operasional.',
    benefits: 'Tagihan listrik turun dan perawatan infrastruktur lebih terencana.',
    implementation: 'Audit beban, pasang peralatan pada satu lokasi, serah terima panduan perawatan.',
    technology: 'Panel surya, sensor level air, lampu dengan sensor gerak.',
    requirements: 'Atap atau lahan yang sesuai, teknisi lokal, dan jadwal perawatan.',
    cost: 'Rp 10-45 juta per paket',
    impact: 'Layanan desa tetap berjalan saat listrik padam dan air lebih terjaga.',
  },
  'resource-management': {
    problem: 'Pembagian air, sampah, dan hasil hutan belum tercatat sehingga mudah menimbulkan sengketa.',
    solution: 'Jadwal dan catatan bersama memberi aturan yang jelas bagi warga.',
    benefits: 'Konflik berkurang dan limbah mendapat nilai ekonomi.',
    implementation: 'Musyawarahkan aturan, pasang alat ukur, tunjuk satu penjaga catatan.',
    technology: 'Sensor sederhana, papan jadwal, buku catatan digital.',
    requirements: 'Kesepakatan warga, alat ukur, dan penjaga yang bertanggung jawab.',
    cost: 'Rp 3-8 juta per titik',
    impact: 'Sumber daya desa digunakan secara adil dan limbah menjadi penghasilan.',
  },
  'community-economic': {
    problem: 'UMKM dan BUMDes mencatat penjualan dan stok secara manual.',
    solution: 'Kasir dan katalog bersama merapikan stok, harga, dan laporan.',
    benefits: 'Stok lebih terkendali dan keuntungan usaha terlihat tiap hari.',
    implementation: 'Input dua ratus produk contoh, latih dua kasir, uji laporan harian.',
    technology: 'Aplikasi kasir, ponsel Android, pencetak struk, kode QR.',
    requirements: 'Admin BUMDes, daftar harga, dan prosedur opname stok.',
    cost: 'Rp 1,5-3 juta untuk peralatan',
    impact: 'Penjualan tercatat rapi dan produk desa lebih mudah dipasarkan.',
  },
  'social-service': {
    problem: 'Catatan posyandu, sekolah, dan bantuan sosial masih memakai kertas.',
    solution: 'Pendataan digital merapikan jadwal, catatan, dan rekomendasi.',
    benefits: 'Waktu tunggu turun dan riwayat layanan tidak hilang.',
    implementation: 'Daftarkan kader, pindahkan contoh catatan, uji pengingat dan laporan.',
    technology: 'WhatsApp, formulir web, grafik pertumbuhan, pengingat otomatis.',
    requirements: 'Kader aktif, daftar warga penerima layanan, dan ponsel yang tersedia.',
    cost: 'Rp 1-3 juta untuk pelatihan dan alat bantu',
    impact: 'Layanan sosial lebih cepat dan datanya dapat ditelusuri kembali.',
  },
};

const slugify = (title) => title
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');

const baseSlugs = new Set([
  'irigasiku-iot', 'lumbungku-desa', 'suratdesa-mandiri', 'jelajah-desa-ar',
  'kasdesa-transparan', 'satudata-petir', 'plts-atap-balai', 'embung-monitor',
  'bumdes-mart-digital', 'posyandu-antri', 'efisheryku-kolam', 'pasar-pagi-qris',
  'absensi-pamong', 'bank-sampah-poin', 'perpus-keliling',
]);

const users = [];
const innovators = [];
const villages = [];

villageSeed.forEach(([name, province, regency, district, potential, infrastructure, description], i) => {
  const innovatorEmail = `inovator${i + 4}@digidesa.id`;
  const villageEmail = `desa${i + 3}@digidesa.id`;
  users.push({ email: innovatorEmail, password: 'demo123', name: innovatorNames[i], role: 'INNOVATOR' });
  users.push({ email: villageEmail, password: 'demo123', name: `Perangkat ${name}`, role: 'VILLAGE' });
  innovators.push({
    userEmail: innovatorEmail,
    name: innovatorNames[i],
    organization: organizations[i],
    bio: `Mengembangkan layanan digital untuk ${potential[0]} dan ${potential[1] ?? 'UMKM'} di ${regency}.`,
    location: `${regency}, ${province}`,
  });
  villages.push({
    userEmail: villageEmail,
    name,
    province,
    regency,
    district,
    description,
    population: 3200 + i * 523 + (i % 4) * 180,
    potential,
    infrastructure,
    digitalReadiness: ['LOW', 'MEDIUM', 'HIGH'][i % 3],
  });
});

const statusCycle = ['PUBLISHED', 'PUBLISHED', 'PUBLISHED', 'PUBLISHED', 'PUBLISHED', 'PUBLISHED', 'PUBLISHED', 'UNDER_REVIEW', 'SUBMITTED', 'DRAFT'];
const innovations = ideas.map(([title, shortDescription, categorySlug], i) => {
  const slug = slugify(title);
  if (!slug || baseSlugs.has(slug)) throw new Error(`Slug tidak unik: ${slug}`);
  const t = categoryTemplates[categorySlug];
  const village = villageSeed[i % villageSeed.length];
  return {
    title,
    slug,
    shortDescription,
    description: `${shortDescription} Solusi ini dikembangkan bersama ${organizations[i % organizations.length]} untuk ${village[0]} dan desa sekitarnya.`,
    categorySlug,
    innovatorName: innovatorNames[i % innovatorNames.length],
    status: statusCycle[i % statusCycle.length],
    problem: `${t.problem} Di ${village[0]}, ${shortDescription.toLowerCase()} belum tersedia secara merata.`,
    solution: t.solution,
    benefits: t.benefits,
    implementation: `${t.implementation} Pilot pertama di ${village[0]}.`,
    technology: t.technology,
    requirements: t.requirements,
    estimatedCost: t.cost,
    impact: `${t.impact} Rencana adopsi awal di ${village[0]}.`,
  };
});

if (new Set(innovations.map((i) => i.slug)).size !== innovations.length) throw new Error('Ada slug inovasi ganda.');

const claimStatuses = ['APPROVED', 'REVIEWING', 'PENDING', 'REJECTED', 'CANCELLED'];
const claimVillages = [...villageSeed.map((v) => v[0]), 'Desa Petir', 'Desa Sembalun', 'Desa Mekarsari', 'Desa Karangrejo', 'Desa Cipanas'];
const claims = Array.from({ length: 60 }, (_, i) => {
  const innovation = innovations[(i * 7) % innovations.length];
  const villageName = claimVillages[(i * 3) % claimVillages.length];
  const status = claimStatuses[i % claimStatuses.length];
  const notes = status === 'PENDING' || status === 'CANCELLED'
    ? undefined
    : status === 'APPROVED'
      ? 'Disetujui — jadwal survei dan pendampingan dibuat.'
      : status === 'REVIEWING'
        ? 'Menunggu verifikasi kapasitas pelaksana di desa.'
        : 'Ditolak sementara — prasyarat operator belum terpenuhi.';
  return {
    innovationSlug: innovation.slug,
    villageName,
    status,
    message: `Kami ingin mencoba ${innovation.title} di ${villageName} untuk kegiatan ${innovation.categorySlug.replace(/-/g, ' ')}.`,
    ...(notes ? { notes } : {}),
  };
});

const lines = [
  '// File yang dihasilkan oleh scripts/generate-seed.mjs. Jangan diedit manual.',
  '// Jalankan: node scripts/generate-seed.mjs',
  '// Data fiktif untuk demo. Deterministik dan aman dijalankan ulang.',
  'import type { SeedUser, SeedInnovator, SeedVillage, SeedInnovation, SeedClaim } from "./seed-data";',
  '',
];

const emit = (name, type, items) => {
  lines.push(`export const ${name}: ${type}[] = [`);
  items.forEach((item) => lines.push(`  ${q(item)},`));
  lines.push('];', '');
};

emit('EXTRA_USERS', 'SeedUser', users);
emit('EXTRA_INNOVATORS', 'SeedInnovator', innovators);
emit('EXTRA_VILLAGES', 'SeedVillage', villages);
emit('EXTRA_INNOVATIONS', 'SeedInnovation', innovations);
emit('EXTRA_CLAIMS', 'SeedClaim', claims);

const content = lines.join('\n');
if (process.argv.includes('--check')) {
  // Mode CI: gagal bila file di repo tidak sama dengan hasil generator.
  let current = '';
  try {
    current = readFileSync(out, 'utf8');
  } catch {
    current = '';
  }
  if (current.replace(/\r\n/g, '\n') !== content) {
    console.error('src/data/seed-extra.ts tidak sinkron dengan scripts/generate-seed.mjs. Jalankan: node scripts/generate-seed.mjs');
    process.exit(1);
  }
  console.log('seed-extra.ts sinkron dengan generator.');
} else {
  writeFileSync(out, content, 'utf8');
  console.log(`Generated ${out}`);
  console.log(`users=${users.length} innovators=${innovators.length} villages=${villages.length} innovations=${innovations.length} claims=${claims.length}`);
  console.log(`published extra=${innovations.filter((i) => i.status === 'PUBLISHED').length}`);
}
