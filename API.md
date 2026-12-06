# API

Semua Route Handler tipis — logika di `src/server/store.ts`, validasi Zod di `src/lib/validation.ts`.
Auth via `auth()` server-side; role TIDAK dipercaya dari client.
Semua mutasi (POST/PATCH) menolak `Origin` yang host-nya berbeda dari `Host` request (403);
request tanpa header Origin (server-to-server/curl) tetap diterima. Error non-`AppError`
disamarkan menjadi "Terjadi kesalahan. Coba lagi." (500) dan hanya kode/nama error yang dicatat.

| Method | Endpoint | Auth | Keterangan |
|---|---|---|---|
| POST | `/api/register` | publik | body: name, email, password (min 8), role (INNOVATOR/VILLAGE). Rate limit 5/jam/IP |
| GET | `/api/auth/[...nextauth]` | publik | Auth.js (credentials + google bila env ada). Login 20 percobaan/10 menit/IP+email |
| GET | `/api/innovations?q&category&sort&page&perPage&all` | publik | `all=1` + filter `status` hanya untuk ADMIN; pengunjung selalu PUBLISHED |
| POST | `/api/innovations` | INNOVATOR | buat draf (Zod `innovationSchema`) |
| PATCH | `/api/innovations` | pemilik/ADMIN | `{id, status?, ...fields}` — transisi divalidasi |
| GET/POST/PATCH | `/api/claims` | login | GET dibatasi role: ADMIN semua; VILLAGE miliknya; INNOVATOR inovasinya. Desa ajukan; admin moderasi |
| GET/POST | `/api/assessment` | publik | POST `{answers[]}` → `{totalScore, level, interpretation, recommendations, saved, assessmentId}`. Disimpan bila akun desa |
| GET | `/api/session` | publik | `{authenticated, name, role}` untuk sinkronisasi navbar setelah login/logout; `no-store` |
| GET | `/api/chat` | publik (role dari sesi) | metadata sesi chatbot: `{role, label, claimScope, userId, retrieval}` |
| POST | `/api/chat` | publik (role dari sesi) | `{message, history?}` → jawaban RAG + sumber + status. Rate limit 30/menit/IP; body maksimal 20 KB |
| GET/PATCH | `/api/notifications` | login | daftar (20 terbaru) + unread; PATCH tandai semua dibaca |
| GET | `/api/health` | publik | `{ok:true}`; tidak membocorkan mode/driver database |
| GET | `/api/admin/analytics` | ADMIN | `{stats, charts, activity}` |

### `/api/chat` — chatbot RAG

Request:
```json
{ "message": "apa potensi Desa Petir?", "history": [{ "from": "user", "text": "..." }] }
```
- `message` dipotong 500 karakter; `history` maksimal 6 pesan.
- Role **tidak** diterima dari body — selalu dibaca dari `auth()` di server.

Response:
```json
{
  "reply": "Berdasarkan data KMS yang ditemukan: …",
  "answer": "…",
  "status": "found | limited | not_found | out_of_scope | needs_permission | needs_clarification",
  "abstained": false,
  "sources": [{ "title": "…", "collection": "villages", "href": "/villages/…", "snippet": "…", "score": 0.8 }],
  "suggestions": ["…"],
  "scopeNote": "…",
  "disclaimer": "…",
  "role": "PUBLIC | INNOVATOR | VILLAGE | ADMIN | KEMENTERIAN",
  "retrieval": { "mode": "lexical-tfidf", "threshold": 0.6, "topK": 3, "scanned": 170, "byCollection": { "innovations": 52, "villages": 20, "innovators": 18, "claims": 65, "documents": 15 } }
}
```
`score` pada sumber hanya untuk audit internal — UI **tidak** menampilkannya sebagai confidence.
Retrieval memakai 4 koleksi KMS sebagai prioritas dan dokumen pendukung website sebagai fallback.
Implementasi leksikal, bukan embedding/generator naskah.

`status` di respons adalah **status jawaban RAG**, bukan status data di MongoDB. Nilainya dihitung di
`src/lib/rag.ts` (retrieval) atau `src/lib/aggregation.ts` (agregat). Badge status data (Tayang, Draf,
Ditinjau) berasal dari field `status` entity dan dirender oleh komponen `Badge` di `src/components/ui.tsx`.

`GET /api/chat` (tanpa body) mengembalikan metadata untuk header UI:

```json
{
  "role": "VILLAGE",
  "label": "Akun Desa",
  "claimScope": "Cakupan klaim: pengajuan desa Anda saja.",
  "userId": "…",
  "retrieval": { "mode": "lexical-tfidf", "threshold": 0.6, "topK": 3 }
}
```

`userId` dipakai UI hanya untuk membuang riwayat `sessionStorage` bila akun berganti di tab yang sama.

Pertanyaan agregasi ("berapa inovasi", "ranking kategori", "adopsi terbanyak", "jumlah desa/inovator")
dijawab lewat `retrieval.mode = "deterministic-aggregate"` — dihitung di server dari data katalog,
tanpa LLM/SQL bebas.

### Cakupan klaim di chatbot

| Role | Detail pengajuan | Agregat status |
|---|---|---|
| `ADMIN` | semua | semua |
| `VILLAGE` | desanya sendiri | desanya sendiri |
| `INNOVATOR` | pengajuan pada inovasinya | inovasinya |
| `KEMENTERIAN` | tidak (hanya agregat) | seluruh pengajuan |
| `PUBLIC` | tidak | tidak |

Filter dilakukan di server sebelum jawaban dibentuk. Detail di-filter oleh `canAccess` di `src/lib/rag.ts`; agregat klaim sudah di-scope di `src/app/api/chat/route.ts`. Keduanya bukan di client.
Jawaban yang memuat klaim menyertakan `scopeNote` yang menjelaskan cakupan role. Pertanyaan klaim
spesifik ("status pengajuan Desa X") ditangani retrieval detail; intent agregat hanya aktif untuk
pertanyaan hitungan/rekap ("jumlah/berapa/total pengajuan"). Bila pertanyaan hitungan menyebut
desa/inovasi tertentu, hanya `ADMIN` yang mendapat rekap terfilter; role lain diarahkan ke retrieval
detail agar `canAccess` menolak atau menampilkan data sesuai kepemilikan.
