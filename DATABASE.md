# DATABASE (`prisma/schema.prisma`, provider MongoDB Atlas)

```
User (email unique, passwordHash?, role incl. KEMENTERIAN)
 ├── 1 Innovator (userId unique) ── N Innovation (innovatorId, categoryId, slug unique)
 │                                   └── N Claim
 └── 1 Village (userId unique) ─── N Claim (villageId, status, message, reviewedBy)
Category (slug unique) ── N Innovation
AssessmentQuestion · AssessmentResult (answers Json, score, level, villageId)
Notification (userId, type, read) · AuditLog (actorId, action, entity)
```

- Relasi via `@db.ObjectId`; integritas transisi di `store.ts`.
- Index Mongo (dideklarasikan di schema, diterapkan lewat `prisma db push`): `Innovation(status, createdAt)`, `Innovation(categoryId)`, `Innovation(innovatorId)`, `Claim(villageId, status)`, `Claim(innovationId)`, `Claim(status, submittedAt)`, `Notification(userId, read)`, `Notification(userId, createdAt)`, `AssessmentResult(villageId, createdAt)`, `AuditLog(createdAt)`, `AuditLog(actorId)`. Tanpa index ini query dashboard/moderasi memindai seluruh koleksi.
- Enum status persis spec §6-7.
- Seed: `prisma/seed.ts` ← `src/data/seed-data.ts` (37 users, 18 inovator, 20 desa, 75 inovasi, 65 klaim, 7 pertanyaan). Data tambahan ada di `src/data/seed-extra.ts`, dibuat oleh `node scripts/generate-seed.mjs`. Korpus RAG memakai 52 inovasi tayang + 20 desa + 18 inovator + 65 klaim + 15 dokumen = 170 node.
  Perintah: `npm run db:push`, lalu `SEED_CONFIRM=yes npm run db:seed` (PowerShell: `$env:SEED_CONFIRM="yes"; npm run db:seed`). Reset: `SEED_CONFIRM=yes npm run db:reset`. Seed menghapus seluruh isi database target, jadi konfirmasi ini wajib.
- Tanpa `DATABASE_URL`: app memakai replika in-memory dari dataset yang sama.
- MongoDB Atlas: isi `DATABASE_URL`. Network Access: izinkan `0.0.0.0/0` agar Vercel terhubung.
- Seed memakai data **fiktif** — tidak ada data pribadi asli.
- `AssessmentResult` dan `Notification` kini dipakai (riwayat assessment + lonceng).
- `AssessmentResult`, `Notification`, `AuditLog` dibersihkan saat seed.
