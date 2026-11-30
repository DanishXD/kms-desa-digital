# Sistem desain KMS Desa Digital

Dokumen ini mencatat keputusan desain setelah perombakan tampilan. Tujuannya mencegah tampilan kembali ke pola template generik.

## Arah visual

Arahnya adalah catatan lapangan institusional. Basisnya kertas hangat, tinta gelap, dan satu aksen merah bata. Halaman tidak bergantung pada kartu bersih berseri, gradien pelangi per kategori, atau tipografi standar.

## Tipografi

- Judul besar dan nama entitas memakai `Instrument Serif` melalui variabel `--font-display`.
- Teks antarmuka dan paragraf memakai `Outfit` melalui variabel `--font-sans`.
-Angka pada statistik dan daftar memakai `font-variant-numeric: tabular-nums` lewat kelas `.num`.
- Judul memakai `tracking-tight` dan `leading` rapat. Label kecil memakai kelas `.eyebrow` dengan spasi antarhuruf lebar.
- Judul halaman dan seksi memakai kalimat biasa, bukan `Title Case`.

## Warna

Satu keluarga warna netral hangat dipakai untuk seluruh permukaan. Aksen hanya merah bata.

| Token | Nilai | Peran |
|---|---|---|
| `brand-50` | `#f5f2eb` | Latar halaman |
| `brand-100` | `#e9e4d8` | Permukaan sekunder dan badge netral |
| `brand-200` | `#d3ccba` | Garis pemisah |
| `brand-300` | `#ada48e` | Border input dan garis lemah |
| `brand-500` | `#555a4e` | Teks pendukung |
| `brand-800` | `#172019` | Garis tebal dan panel gelap |
| `brand-900` | `#0d1410` | Teks utama, header, tombol utama |
| `accent-400` | `#d96a3a` | Aksen, status menunggu, CTA |
| `accent-500` | `#b4522a` | Hover aksen dan fokus |

Warna status tetap memakai merah untuk ditolak dan biru/abu netral untuk informasi, tetapi saturasinya diredam.

## Permukaan dan tekstur

Kartu tidak memakai `ring` dan `shadow` secara bersamaan. Permukaan dibedakan oleh garis atas, latar putih, dan jarak. Hero dan panel CTA memakai latar gelap dengan overlay noise halus lewat kelas `.grain`.

Semua kategori memakai motif garis diagonal yang sama dan ikon garis, bukan sepuluh gradien berbeda.

## Layout

- Konten dibatasi `max-w-6xl` dan diberi margin otomatis.
- Hero memakai grid dua kolom dengan rasio tujuh dan lima. Ringkasan data berada di kolom kanan yang dipisah garis vertikal.
- Bagian langkah memakai tiga kolom tanpa kartu, dengan offset vertikal agar tidak simetris kaku.
- Katalog unggulan memakai grid dua belas kolom dengan lebar `5, 4, 3, 3, 4, 5` supaya dua baris terisi penuh.
- Daftar kategori memakai dua kolom daftar bergaris, bukan petakan kartu.
- Navbar atas memakai state aktif berupa garis bawah aksen.

## Interaksi

- Semua tombol memiliki transisi 200 ms dan反馈 tekan `active:translate-y-px`.
- Input dan tombol memiliki focus ring aksen.
- Kartu mengangkat sedikit saat hover dan ikon panah bergeser.
- Grafik admin mematikan animasi agar langsung terbaca saat halaman dimuat.

## Komponen yang berubah

- `src/app/globals.css` sebagai token, font, noise, dan aturan fokus.
- `src/app/layout.tsx` untuk memuat font.
- `src/app/page.tsx` untuk halaman awal.
- `src/components/cards.tsx` untuk kartu inovasi, desa, dan inovator.
- `src/components/ui.tsx` untuk badge, tombol, input, statistik, dan judul seksi.
- `src/components/charts.tsx` untuk grafik admin.
- `src/components/icons.tsx` untuk motif kategori yang seragam.
- `src/components/navbar.tsx` dan `src/components/layout.tsx` untuk navigasi dan footer.
- `src/components/chat-fab.tsx` untuk panel chat.

Fungsi aplikasi tidak diubah. Autorisasi, RAG, database, dan alur penulisan tetap seperti sebelumnya.
