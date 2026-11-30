# Cara Kerja Chatbot RAG KMS Desa Digital

Dokumen ini menjelaskan alur chatbot dari pertanyaan pengguna sampai jawaban + sumber,
termasuk dari mana badge status diambil dan siapa yang boleh melihat pengajuan adopsi.

## Ringkas

Chatbot di website ini adalah **RAG leksikal deterministik**, bukan LLM generatif.
Artinya:

1. Pertanyaan dicocokkan ke kumpulan pengetahuan (knowledge nodes) yang sudah ada.
2. Hanya node dengan skor di atas ambang yang dipakai.
3. Jawaban disusun dari teks node tersebut (template), bukan dikarang oleh model bahasa.
4. Jika tidak ada bukti yang cukup, chatbot **abstain** dan tidak menjawab.

Ini sengaja dibedakan dari baseline riset RAGAS di laporan yang memakai embedding
`mxbai-embed-large` + generator Qwen. Website tidak mengklaim angka RAGAS historis.

## Alur request

```mermaid
flowchart TD
    A[Pengguna mengetik pertanyaan] --> B[POST /api/chat<br/>message + maks. 6 pesan histori]
    B --> C{Rate limit 30/menit/IP}
    C -- lolos --> D[auth() membaca role dari sesi server]
    C -- gagal --> R429[429 Terlalu banyak permintaan]
    D --> E[buildKnowledgeNodes<br/>52 inovasi tayang + 20 desa + 18 inovator + 65 pengajuan + 15 dokumen]
    E --> F{Intent agregasi?<br/>jumlah/berapa/ranking}
    F -- ya --> G[Hitung deterministik dari data<br/>bukan LLM]
    F -- tidak --> H[Tokenisasi + skor TF-IDF]
    H --> I[Filter canAccess sesuai role<br/>sebelum skor dipakai]
    I --> J{Ada skor >= 0,6?}
    J -- tidak --> K[Abstain:<br/>limited / not_found / out_of_scope / needs_permission]
    J -- ya --> L[Ambil top-3<br/>KMS dulu, dokumen fallback]
    L --> M[Susun jawaban template + sumber + tautan]
    G --> N[Respons JSON]
    K --> N
    M --> N
    N --> O[UI menampilkan jawaban, badge status, sumber, scopeNote]
```

## 1. Siapa yang bertanya (role)

Role **selalu** dibaca dari sesi server (`auth()`), bukan dari body request. Client tidak bisa
mengaku ADMIN dengan mengubah JSON.

| Role | Label di chatbot | Hak atas pengajuan adopsi |
|---|---|---|
| `ADMIN` | Admin KMS | Semua pengajuan (detail + agregat) |
| `VILLAGE` | Akun Desa | Pengajuan desanya sendiri |
| `INNOVATOR` | Akun Inovator | Pengajuan pada inovasi miliknya |
| `KEMENTERIAN` | Kementerian (baca-saja) | Agregat saja; detail tidak ditampilkan |
| `PUBLIC` | Publik (belum masuk) | Tidak ada akses |

Aturan ini ditegakkan di `canAccess()` (`src/lib/rag.ts`) **sebelum** jawaban dibentuk.
Jika sebuah pengajuan relevan tetapi role tidak berhak, chatbot mengembalikan
`status: "needs_permission"` dan tidak membocorkan isi pengajuan.

Jawaban yang memuat pengajuan selalu menyertakan `scopeNote`, misalnya
“Cakupan klaim: pengajuan desa Anda (Desa Petir) saja.”

## 2. Korpus pengetahuan

`buildKnowledgeNodes()` (`src/server/rag-source.ts`) menyusun node dari MongoDB:

| Koleksi | Isi | Sensitivitas |
|---|---|---|
| `innovations` | inovasi berstatus `PUBLISHED` | publik |
| `villages` | profil desa + potensi | publik |
| `innovators` | profil inovator | publik |
| `claims` | pengajuan adopsi + status + catatan | klaim (role-scoped) |
| `documents` | 15 dokumen pendukung website (alur adopsi, assessment, fitur, batasan, glosarium, FAQ, dll.) | publik |

Total pada data demo: **170 node** (52 inovasi tayang + 20 desa + 18 inovator + 65 pengajuan + 15 dokumen). Angka ini berasal dari `src/data/seed-data.ts` dan `src/data/seed-extra.ts` setelah `npx prisma db seed`.

Data tambahan dibuat dengan `node scripts/generate-seed.mjs`. Script itu menulis `src/data/seed-extra.ts` secara deterministik, jadi menjalankannya ulang tidak mengubah isi. `seed-data.ts` menggabungkan data bawaan dan data hasil generator. Seluruh nama, email, dan lokasi bersifat fiktif. Untuk menerapkannya ke MongoDB jalankan `npx prisma db seed`; untuk mode demo tanpa database, data langsung terbaca dari modul yang sama.

## 3. Retrieval

`retrieve()` (`src/lib/rag.ts`):

1. **Tokenisasi**: huruf kecil, pisah non-alfanumerik, buang stopword Indonesia.
2. **IDF**: kata yang jarang muncul diberi bobot lebih tinggi.
3. **Skor node**: rasio token kueri yang cocok dengan node, dibobot IDF ringan → rentang 0–1.
4. **Filter role**: node yang tidak boleh diakses dibuang sebelum ranking.
5. **Threshold 0,6**: hanya node dengan skor ≥ 0,6 yang dipakai.
6. **Top-3**: maksimal tiga node KMS; dokumen pendukung menjadi fallback bila KMS tidak cocok
   atau pertanyaan bersifat meta tentang produk.
7. **Jawaban**: maksimal lima poin `judul — ringkasan`, lalu daftar sumber + tautan.

Jika skor tertinggi 0,3–0,6, chatbot menampilkan `limited` dan sumber terdekat sebagai petunjuk,
bukan jawaban final. Jika tidak ada sama sekali, `not_found`.

## 4. Agregasi/ranking

Pertanyaan seperti “berapa inovasi”, “ranking kategori”, “adopsi terbanyak”, atau
“jumlah pengajuan per status” tidak memakai retrieval biasa. `aggregateAnswer()`
(`src/lib/aggregation.ts`) hanya menjalankan intent yang di-allowlist dan menghitung langsung
dari data server. Tidak ada text-to-SQL bebas dan tidak ada angka yang dikarang LLM.

Data klaim yang dipakai agregasi sudah di-scope lebih dulu di route:

- ADMIN → semua pengajuan
- VILLAGE → pengajuan desanya
- INNOVATOR → pengajuan pada inovasinya
- KEMENTERIAN → semua pengajuan, tetapi hanya angka agregat
- PUBLIC → tidak mendapat data klaim

Pertanyaan klaim spesifik ("status pengajuan Desa Petir") sengaja tidak dianggap agregasi;
pertanyaan itu masuk ke retrieval detail agar filter role dan `scopeNote` berlaku. Pertanyaan
hitungan yang menyebut desa/inovasi tertentu ("berapa pengajuan Desa Petir") hanya direkap untuk
ADMIN; role lain diarahkan ke retrieval detail supaya `canAccess` menolak data milik pihak lain.

## 5. Dari mana badge status diambil?

Ada **dua jenis badge** yang berbeda:

### a. Badge status jawaban (di panel chatbot)

Diambil dari field `status` pada respons `POST /api/chat`. Nilainya dihitung oleh mesin RAG:

| Badge | Nilai | Kapan muncul |
|---|---|---|
| Sumber ditemukan | `found` | Ada node dengan skor ≥ 0,6 |
| Informasi terbatas | `limited` | Skor 0,3–0,6, atau intent agregasi tidak didukung |
| Tidak ditemukan | `not_found` | Tidak ada node yang cocok |
| Di luar cakupan | `out_of_scope` | Pertanyaan di luar domain KMS |
| Akses dibatasi | `needs_permission` | Node relevan ada, tetapi role tidak berhak |
| Butuh klarifikasi | `needs_clarification` | Pertanyaan kosong/terlalu umum |

Di bawah badge, UI menampilkan metadata retrieval: `TF-IDF · ambang 0,6 · top-3 · 170 node`
atau `Dihitung dari N entri data` untuk agregasi. Jadi badge tidak di-hardcode di client.

### b. Badge status data (di katalog, dashboard, admin)

Diambil dari field `status` entity di database melalui Prisma:

- `Innovation.status`: `DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `PUBLISHED`, `REVISION_REQUIRED`
- `Claim.status`: `PENDING`, `REVIEWING`, `APPROVED`, `REJECTED`, `CANCELLED`

Komponen `Badge` (`src/components/ui.tsx`) hanya memetakan nilai tersebut ke label dan warna.
Jika badge bertuliskan “Tayang”, artinya `Innovation.status === "PUBLISHED"` di database.

## 6. Kenapa chat tidak hilang saat refresh?

- Riwayat percakapan disimpan di `sessionStorage` (`kms-chat-v1`). Refresh tidak
  menghapusnya; menutup tab akan menghapusnya. Setelah refresh penuh, panel mulai
  tertutup, tetapi riwayat muncul lagi saat tombol chat dibuka.
- Tautan sumber internal memakai `next/link`, sehingga navigasi antar halaman tidak
  me-reload seluruh aplikasi dan panel chat tetap terbuka.
- Tombol **Bersihkan** menghapus riwayat dari `sessionStorage`.
- Riwayat tidak dikirim ke server untuk disimpan; server hanya menerima maksimal 6 pesan
  terakhir sebagai konteks follow-up.
- Riwayat membawa `role` dan `userId` pemiliknya. Jika akun berganti di tab yang sama,
  riwayat lama dibuang agar data pengajuan tidak terbaca oleh akun berikutnya.

## 7. Batasan yang harus disebut saat bimbingan

- Retrieval leksikal, bukan embedding semantik. Pertanyaan dengan sinonim yang jauh
  (mis. “pengairan” vs “irigasi”) bisa tidak cocok.
- Threshold 0,6 adalah rancangan, belum dikalibrasi pada dataset resmi.
- Evaluasi RAGAS di laporan berasal dari PoC terpisah, bukan dari chatbot website ini.
- Usability dinilai lewat inspeksi heuristik, bukan uji pengguna nyata.
- Data demo bersifat fiktif; hak distribusi data internal KMS, Buku Inovasi IPB, dan
  Profil Desa Petir perlu dikonfirmasi sebelum lampiran dibagikan.

## 8. File terkait

| File | Peran |
|---|---|
| `src/lib/rag.ts` | tokenisasi, skor, filter role, abstention, perakitan jawaban |
| `src/lib/aggregation.ts` | intent agregasi deterministik |
| `src/server/rag-source.ts` | penyusunan 170 node korpus |
| `src/server/rag-documents-extra.ts` | 8 dokumen pendukung tambahan |
| `scripts/generate-seed.mjs` | generator deterministik untuk data dummy tambahan |
| `src/app/api/chat/route.ts` | endpoint GET metadata + POST chat, scope klaim |
| `src/components/chat-fab.tsx` | UI chat, badge, persistensi, tautan internal |
| `src/components/ui.tsx` | badge status data |
| `src/lib/access.ts` | `claimFilterFor` untuk API/dashboard |
