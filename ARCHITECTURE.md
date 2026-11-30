# ARCHITECTURE

```
src/
├── app/                    # Next.js App Router
│   ├── page.tsx            # Home (hero, search, featured, CTA)
│   ├── innovations/        # list + [slug] detail + ClaimBox
│   ├── villages/ innovators/ assessment/ login/ register/
│   ├── dashboard/          # guard role INNOVATOR/VILLAGE/KEMENTERIAN
│   │   ├── innovations/new| [id]   # CRUD + SubmitBar (transisi status)
│   │   └── claims/         # tracker desa + batalkan
│   ├── admin/              # guard ADMIN: KPI + Charts + moderasi
│   ├── api/                # Route Handlers tipis → server/store.ts
│   │   ├── chat/route.ts   # RAG: sesi server → buildKnowledgeNodes → retrieve
│   │   ├── claims/         # baca dibatasi role
│   │   ├── notifications/  # GET/PATCH
│   │   └── health/         # GET + cron
│   ├── error.tsx loading.tsx
│   ├── sitemap.ts robots.ts
├── components/navbar.ts    # klien, sinkron sesi lewat /api/session
├── components/layout.tsx   # footer (navbar dipindah ke navbar.tsx)
├── components/             # ui, cards,
│                           # search-filter, claim-box, innovation-form,
│                           # assessment-wizard, charts, moderate, actions,
│                           # chat-fab (sumber/status/abstain/disclaimer)
├── server/store.ts         # SATU repository: Prisma bila DATABASE_URL ada,
│                           # fallback memori (seed-data) bila tidak.
│                           # Business rules (§32) + guard transisi di sini.
├── server/rag-source.ts    # korpus RAG: 4 koleksi KMS + 15 dokumen pendukung website
├── server/rag-documents-extra.ts # 8 dokumen pendukung tambahan
├── lib/                    # scoring.ts, validation.ts (Zod), utils.ts,
│                           # access.ts (claimFilterFor, canListAllInnovations),
│                           # rate-limit.ts, site.ts, aggregation.ts, rag.ts, unit tests
├── data/seed-data.ts       # dataset fiktif + gabungan data tambahan (seed + mode demo)
├── data/seed-extra.ts       # data tambahan dari scripts/generate-seed.mjs
├── scripts/generate-seed.mjs # generator deterministik, aman dijalankan ulang
├── auth.ts                 # Auth.js v5: Credentials (rate limit) + Google opsional, JWT
└── middleware              # tidak dipakai — guard via auth() di layout/page/API
```

## Keputusan penting

- **Tanpa middleware file**: guard di server (`auth()` + redirect + 401/403).
- **JWT session tanpa adapter DB**: login tetap jalan dalam mode demo.
- **Store ganda**: satu interface, dua backend. Mode demo = baca dari seed, tulis ke memori.
- **Dataset fiktif diperbesar**: 37 users, 18 inovator, 20 desa, 75 inovasi, 65 klaim, 7 pertanyaan.
  Korpus RAG berisi 170 node (52 inovasi tayang + 20 desa + 18 inovator + 65 klaim + 15 dokumen).
  Data tambahan berada di file terpisah dan dibuat oleh `node scripts/generate-seed.mjs`.
  Jalankan `npx prisma db seed` untuk menerapkannya ke MongoDB.
- **Design**: token brand hijau civic via `@theme` Tailwind v4.
- **Chatbot RAG** (selaras Laporan Akhir): `src/lib/rag.ts` murni — retrieval KMS lebih dulu,
  dokumen pendukung sebagai fallback, threshold 0,6 / top-k 3, filter role + abstention sebelum
  generation, sumber/tautan, status keyakinan kualitatif. Role berasal dari `auth()`.
  Retrieval leksikal deterministik — jangan diklaim sebagai embedding mxbai/Ollama atau generator.
  Riwayat chat disimpan di `sessionStorage` (bukan server) agar tahan refresh dan hilang saat tab ditutup;
  tautan sumber internal memakai `next/link` agar tidak me-reload halaman.
- **Akses data**: `claimFilterFor` + `listClaimsForUser` memastikan klaim hanya terbaca sesuai role.
  Detail klaim di chatbot: ADMIN semua, VILLAGE desanya, INNOVATOR inovasinya; KEMENTERIAN hanya
  agregat; PUBLIC tidak mendapat akses. `canAccess` di `src/lib/rag.ts` menegakkan aturan ini
  sebelum skor retrieval dan menyertakan `scopeNote` di jawaban.
- **Rate limit**: in-memory fixed window (best-effort di serverless).
- **Vitest** dibatasi ke `src/**/*.test.ts` via `vitest.config.mjs`.
- **Agregasi/ranking deterministik**: `lib/aggregation.ts` hanya menjawab intent yang di-allowlist;
  agregat klaim memakai data yang sudah di-scope route (ADMIN semua, VILLAGE desanya, INNOVATOR
  inovasinya, KEMENTERIAN agregat, PUBLIC ditolak). Tidak ada text-to-SQL bebas.
- **SEO**: `siteUrl()` resolve origin dari env/Vercel/localhost.
- **Deploy**: Vercel + MongoDB Atlas, cron health harian, smoke test.
