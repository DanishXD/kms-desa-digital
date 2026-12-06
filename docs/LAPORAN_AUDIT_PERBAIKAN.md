# Laporan Perbaikan Audit KMS Desa Digital

Tanggal: 6 Desember 2026
Repo: `C:\Users\danis\Documents\PPKBP\WEBSITE` (branch `main`, belum di-push)
Baseline: commit `d8027b7` (redesign editorial, sudah di produksi)
Hasil: 196 test lulus, 29 file test; jumlah commit perbaikan di atas `d8027b7` dihitung dari `git log --oneline d8027b7..HEAD` (15 per commit terakhir ini), bukan dikunci manual di laporan.

## Ringkasan

Seluruh temuan audit dikerjakan dalam 7 fase berurutan. Tiap fase berakhir dengan
`npx tsc --noEmit`, `npm run lint`, dan `npm test` hijau, lalu di-commit terpisah.
Fase terakhir juga menjalankan `npm run build`. Putaran verifikasi kedua menambah
perbaikan untuk sesi, store, dialog chat, header, dan test route yang belum ada.

| Fase | Commit | Isi |
|---|---|---|
| 1 | `d6f9104` | Validasi & integritas data inovasi/klaim/register |
| 2 | `bec5f50` | Scope otorisasi dashboard & kebijakan sesi |
| 3 | `7293b68` | Mutasi klaim race-safe & log server aman |
| 4 | `6c33e63` | Penutupan kebocoran error + hardening response API |
| 5 | `395d8e2` | Input, limit, semantik adopsi, korpus RAG, seed guard |
| 6 | `43eaa83` | Polish UI: pencarian, pagination, a11y, kontras, CI, index |
| 7 | `7787e71` | Test integrasi route, drift generator seed, dokumentasi |
| verifikasi | `e1cd3ca` | Hint kata sandi register disamakan dengan minimum 8 |
| verifikasi | `1af5937` | Sesi tahan DB error, store fail-closed, UX dialog chat |
| verifikasi | `215c0e7` | Test notifications/register/assessment/analytics/IDOR + HIGH-04 |
| verifikasi | `754de1f` | Laporan audit diperbarui |
| verifikasi | `7d2fdcc` | Filter klaim kosong fail-closed + test session/HIGH-04 route |
| verifikasi | `f4d27ff` | Laporan audit diperbarui |
| verifikasi | (commit ini) | 4 sisa audit: safeCallback, fallback relasi yatim, satu loader chat, validasi status/Origin |

### Putaran verifikasi keempat

1. `safeCallback` menolak karakter kontrol (`\u0000-\u001f`, `\u007f`) dan backslash, lalu
   memvalidasi lewat `new URL(value, "https://x.invalid")` dan memastikan origin tetap.
2. `listInnovations`/`listClaims` tidak lagi mengembalikan daftar kosong saat relasi wajib
   yatim: query diulang tanpa `include`, label diisi lewat lookup terpisah, `logError` tetap.
3. Chat memakai satu loader (`loadKnowledgeData`) untuk korpus dan agregasi; klaim tidak
   di-cache 30 detik, data publik di-cache.
4. `PATCH /api/notifications` memeriksa Origin; `status` di GET klaim/inovasi divalidasi
   enum (nilai asing diabaikan); GET klaim dibungkus `publicError`; `mine` wajib string.

## Tabel temuan → status

| ID | Status | File utama | Test |
|---|---|---|---|
| 1.x — validasi & integritas data inovasi/klaim/register | SELESAI | `src/lib/validation.ts`, `src/server/store.ts`, `src/app/api/innovations/route.ts` | `validation.test.ts`, `store.test.ts` |
| 2.x — scope otorisasi dashboard, sesi, penanganan role | SELESAI | `src/app/dashboard/page.tsx`, `src/lib/access.ts`, `src/auth.ts`, `src/lib/auth-policy.ts` | `auth-policy.test.ts`, `store.test.ts` |
| 2.x lanjutan — filter klaim kosong | SELESAI | `src/server/store.ts` (`listClaims` fail-closed untuk `""`), `src/app/admin/claims/page.tsx` | `store.test.ts` |
| 3.1 — optimistic locking transisi status | SELESAI | `src/server/store.ts` (`updateMany` + cek `count`, cek ulang di memori) | `store-db.test.ts` |
| 3.2 — klaim ganda saat request bersamaan | SELESAI | `src/lib/claims.ts`, `src/server/store.ts` | `claims.test.ts`, `store-db.test.ts` |
| 3.3 — audit/notify non-fatal & log aman | SELESAI | `src/lib/errors.ts`, `src/server/store.ts` | `errors.test.ts` |
| 4.1 — kebocoran pesan error ke klien | SELESAI | semua `src/app/api/*/route.ts` via `publicError` | `route.test.ts` (8 file) |
| 4.2 — `callbackUrl` open redirect | SELESAI | `src/lib/auth-policy.ts`, `src/app/login/page.tsx` | `auth-policy.test.ts` |
| 4.3 — RAG oracle (hitungan node terlarang) | SELESAI | `src/lib/rag.ts` | `rag.test.ts` |
| 4.4 — jumlah entri belum tayang bocor ke non-ADMIN | SELESAI | `src/lib/aggregation.ts` | `aggregation.test.ts` |
| 4.5 — security headers/CSP/`x-powered-by` | SELESAI | `next.config.ts`, `src/lib/security-headers.ts` | `security-headers.test.ts` |
| 4.6 — cek Origin pada mutasi | SELESAI | `src/lib/origin.ts`, route POST/PATCH | `origin.test.ts`, route tests |
| 4.7 — DTO publik & kebijakan `notes` | SELESAI | `src/server/store.ts`, `src/server/rag-source.ts` | `store.test.ts` |
| 4.8 — health check membocorkan mode DB | SELESAI | `src/app/api/health/route.ts` | `health/route.test.ts` |
| 5.1 — `?page=abc` menghasilkan NaN | SELESAI | `src/lib/query.ts`, `src/app/innovations/page.tsx` | `query.test.ts` |
| 5.2 — limiter tumbuh tanpa batas | SELESAI | `src/lib/rate-limit.ts` | `rate-limit.test.ts` |
| 5.3 — email login tidak dinormalisasi | SELESAI | `src/server/store.ts`, `src/auth.ts` | `store.test.ts` |
| 5.4 — user enumeration lewat waktu bcrypt | SELESAI | `src/server/store.ts` (dummy hash) | `store.test.ts` |
| 5.5 — assessment tidak wajib lengkap | SELESAI | `src/lib/scoring.ts`, `src/app/api/assessment/route.ts` | `scoring.test.ts`, `assessment/route.test.ts` |
| 5.6 — semantik adopsi tidak konsisten | SELESAI | `src/server/store.ts` | `store.test.ts` |
| 5.7 — paritas pencarian dua backend & tie-breaker | SELESAI | `src/server/store.ts` | `store.test.ts` |
| 5.8 — korpus RAG, cache, batas body | SELESAI | `src/server/rag-source.ts`, `src/app/api/chat/route.ts` | `chat/route.test.ts` |
| 5.9 — seed menghapus DB tanpa guard | SELESAI | `prisma/seed.ts`, `src/lib/seed-confirm.ts`, `README.md`, `DATABASE.md` | `seed-confirm.test.ts` |
| 6.1 — debounce mencari mengganti URL duplikat | SELESAI | `src/components/search-filter.tsx`, `src/lib/search.ts` | `search.test.ts` |
| 6.2 — halaman admin tanpa pagination | SELESAI | `src/app/admin/innovations/page.tsx`, `src/app/admin/claims/page.tsx`, `src/components/ui.tsx` | `search.test.ts` (`paginate`) |
| 6.3 — import store server di client bundle | SELESAI | `src/components/assessment-wizard.tsx` (type lokal) | diverifikasi `npm run build` |
| 6.4 — label/aria/pesan error & refresh daftar | SELESAI | `actions.tsx`, `moderate.tsx`, `claim-box.tsx`, `assessment-wizard.tsx`, `notification-bell.tsx`, `chat-fab.tsx` | murni UI → lint/build |
| 6.5 — kontras warna di bawah AA | SELESAI | `src/app/globals.css`, `scripts/contrast-check.mjs`, `package.json` | `npm run check:contrast` (19 pasangan) |
| 6.6 — CI, dependensi tak terpakai, versi `next-auth` | SELESAI | `.github/workflows/ci.yml`, `package.json`/lock | CI |
| 6.7 — index Prisma untuk query berat | SELESAI | `prisma/schema.prisma`, `DATABASE.md` | `npx prisma validate` |
| 7.x — test integrasi route, drift seed, docs | SELESAI | 9 route test, `scripts/generate-seed.mjs`, `API.md`, `README.md` | 187 test total |

Catatan: baris `1.x`, `2.x`, dan `7.x` merangkum temuan per fase karena brief
memakai penomoran fase; item 3.x–6.x dilaporkan satu per satu.

## Keputusan mandiri

- **3.2** — Unique index untuk klaim aktif ditolak karena MongoDB memperlakukan
  `null` sebagai nilai unik bermasalah dan `@@unique([innovationId, villageId, status])`
  akan melarang riwayat klaim (mis. dua klaim `REJECTED`). Dipakai pola
  **create lalu cek ulang**: setelah `create`, klaim aktif diurutkan
  `submittedAt, id`; yang kalah balapan menghapus barisnya sendiri dan
  mengembalikan 409 "masih aktif". Klaim tertua dipertahankan.
- **4.7** — `userId`, `phone`, `latitude`, `longitude` dibuang dari DTO publik
  desa/inovator; `SessionUser` internal tetap memuat id. Catatan moderator:
  tetap terlihat oleh ADMIN dan desa pemilik di halaman pengajuan,
  disembunyikan dari INNOVATOR, dan **dihapus dari korpus RAG untuk semua
  role** (pilihan paling konservatif; ADMIN tetap bisa membacanya di halaman
  klaim).
- **5.6** — "Adopsi" didefinisikan sebagai klaim `APPROVED`; sisi inovasi
  menghitung desa unik, sisi desa menghitung inovasi unik. Nama field
  `claimCount` dipertahankan agar UI tidak berubah. Klaim
  `PENDING/REVIEWING/CANCELLED` tidak lagi menaikkan angka.
- **6.7** — Hanya `@@index` biasa (bukan `@@unique`) yang ditambahkan:
  `Innovation(status, createdAt)`, `Innovation(categoryId)`,
  `Innovation(innovatorId)`, `Claim(villageId, status)`,
  `Claim(innovationId)`, `Claim(status, submittedAt)`,
  `Notification(userId, read)`, `Notification(userId, createdAt)`,
  `AssessmentResult(villageId, createdAt)`, `AuditLog(createdAt)`,
  `AuditLog(actorId)`. **Tidak** dijalankan `db push` ke Atlas produksi;
  perintahnya didokumentasikan.

Keputusan tambahan dari putaran verifikasi:

- Refresh JWT saat DB error **tidak** mengubah token dan tidak memperbarui
  `checkedAt`; sesi hidup sampai `maxAge` dan refresh diulang. Hanya hasil
  lookup `null` (user terbukti tidak ada) yang mencabut role.
- `upgrade-insecure-requests` dihapus dari CSP produksi agar build lokal/preview
  http bisa diuji tanpa memaksa upgrade subresource ke https.
- Korpus tidak lagi ditulis sebagai angka tetap di teks bantuan chat ("170 node:
  52 inovasi…") karena angka itu cepat basi; deskripsi kini generik.

## Yang sengaja tidak diubah

- **CRIT-01**: kredensial akun demo tetap tampil di footer dan halaman login
  (keputusan produk; proyek kuliah). Hanya `SEED_CONFIRM=yes` yang ditambahkan
  ke seed.
- Google OAuth tetap nonaktif; `signIn` menolak semua provider selain
  `credentials` sampai ada pemetaan `User` lokal.
- Rate limit tetap in-memory (tanpa Redis), cukup dikokohkan dengan batas key
  + prune.
- Arsitektur tetap: tanpa `middleware.ts`/proxy, JWT tanpa adapter, satu
  repository dua backend, retrieval leksikal deterministik, desain editorial
  "field notes".
- `AGENTS.md` tetap tracked (INFO-01); `next dev` masih menulis ulang blok
  aturannya.
- Tanpa migrasi framework/library. Dependensi yang dihapus hanya yang
  benar-benar tak terpakai (`@auth/prisma-adapter`, `@types/bcryptjs`);
  `next-auth` dipin ke `5.0.0-beta.32`.

## Batas verifikasi (jujur)

- Tidak ada browser otomatis di sesi ini, jadi tab Console tidak bisa dibaca.
  Yang terbukti: header CSP penuh dari server lokal, halaman `/`, `/login`,
  `/innovations` merespons 200, dan `/admin` setelah login merender HTML
  (38 KB) dengan data. Recharts berjalan client-side; CSP mengizinkan
  `script-src 'unsafe-inline'`/`style-src 'unsafe-inline'` dan `connect-src 'self'`,
  tetapi render grafik di browser belum diverifikasi.
- `npm run smoke` dan `curl` pertama dijalankan terhadap **produksi lama**
  (`d8027b7`), bukan kode baru. Header baru diverifikasi dari `next start` lokal.
- HIGH-04 diverifikasi lewat test store (field `solution`/`impact` tetap ada
  saat draf diajukan), bukan klik di browser.

## Hasil verifikasi

- **Test:** 71 (baseline) → 91 → 100 → 106 → 111 → 141 → 147 → 164 → 183 →
  187 → 196, 29 file test.
- Tiap fase: `npx tsc --noEmit` ✓, `npm run lint` ✓, `npm test` ✓.
- Putaran akhir: `npm run build` ✓ (25 route), `npm run check:contrast` ✓
  (19/19), `npx prisma validate` ✓,
  `node scripts/generate-seed.mjs --check` ✓.
- Working tree bersih setelah commit terakhir (sebelum dokumen ini).

## Langkah manual pasca-deploy

1. Push commit ke branch, deploy **preview** Vercel lebih dulu.
2. Buka `/`, `/login`, `/innovations`, `/admin` di browser preview dan cek tab
   Console (CSP, hidrasi, Recharts).
3. Snapshot Atlas, lalu `npx prisma db push` dengan `DATABASE_URL` produksi
   (hanya menambah index).
4. Login admin, edit inovasi yang punya `solution`/`impact`, klik "Ajukan", dan
   pastikan field tetap ada.
5. Ajukan klaim dari akun desa, moderasi di `/admin/claims`, coba batalkan klaim
   desa lain (harus 403), buka `/admin/innovations?page=1` dan
   `/innovations?page=abc` (harus halaman 1).
6. Jalankan ulang `npm run smoke` dan `curl -sI` terhadap URL preview, lalu
   produksi setelah lolos.
7. Jangan set `SEED_CONFIRM` di environment produksi.
