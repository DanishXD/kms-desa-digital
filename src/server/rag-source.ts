// Menyusun korpus RAG dari repository KMS yang sudah ada (Prisma / demo memori)
// ditambah sekumpulan kecil "dokumen pendukung" berisi konten nyata website.
//
// Pisah dari route supaya kontrak retrieval tetap bisa diuji tanpa I/O.
// Tidak ada konten dokumen research (Buku Inovasi IPB / Profil Desa Petir) yang
// dipalsukan di sini: fallback memakai informasi yang memang ada di website.
import { listClaims, listInnovations, listInnovators, listVillages } from "@/server/store";
import { EXTRA_DOCUMENTS } from "@/server/rag-documents-extra";
import type { KnowledgeNode } from "@/lib/rag";

const asText = (v: unknown): string => {
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v.map(asText).join(", ");
  if (v && typeof v === "object") return JSON.stringify(v);
  return "";
};

/** Dokumen pendukung = fitur/kebijakan yang benar-benar tersedia di website. */
const DOCUMENTS: KnowledgeNode[] = [
  {
    id: "doc_adopsi",
    collection: "documents",
    title: "Cara mengajukan adopsi inovasi",
    text: "cara adopsi inovasi ajukan klaim daftar akun desa buka halaman inovasi isi form adopsi pantau status dashboard pengajuan saya admin meninjau",
    answer: "Daftar sebagai akun Desa, buka halaman inovasi, isi form Adopsi, lalu pantau status di Dashboard → Pengajuan Saya. Admin akan meninjau pengajuan.",
    href: "/innovations",
    sensitivity: "public",
  },
  {
    id: "doc_status_klaim",
    collection: "documents",
    title: "Alur status pengajuan adopsi",
    text: "status pengajuan adopsi klaim menunggu ditinjau disetujui ditolak dibatalkan alur review",
    answer: "Status pengajuan: PENDING → REVIEWING → APPROVED atau REJECTED. Pengaju dapat membatalkan pengajuan yang masih aktif.",
    href: "/dashboard/claims",
    sensitivity: "public",
  },
  {
    id: "doc_assessment",
    collection: "documents",
    title: "Assessment kesiapan digital desa",
    text: "assessment kesiapan digital skor level LOW MEDIUM HIGH rekomendasi prioritas tujuh pertanyaan tiga menit",
    answer: "Assessment tersedia di halaman Assessment: 7 pertanyaan (±3 menit), menghasilkan skor 0–100, level LOW/MEDIUM/HIGH, dan rekomendasi prioritas.",
    href: "/assessment",
    sensitivity: "public",
  },
  {
    id: "doc_tentang_kms",
    collection: "documents",
    title: "Tentang KMS Desa Digital Indonesia",
    text: "apa itu kms desa digital indonesia pengertian definisi kms desa digital sistem manajemen pengetahuan katalog inovasi direktori desa inovator pengajuan adopsi assessment kesiapan digital moderasi admin agregasi peringkat chatbot peran inovator desa admin kementerian",
    answer: "KMS Desa Digital Indonesia adalah sistem manajemen pengetahuan untuk berbagi inovasi, potensi, dan teknologi desa. Fitur utamanya: katalog inovasi, direktori desa dan inovator, pengajuan adopsi, assessment kesiapan digital, agregasi/peringkat, moderasi admin, dan chatbot.",
    href: "/",
    sensitivity: "public",
  },
  {
    id: "doc_fitur_kms",
    collection: "documents",
    title: "Fitur KMS Desa Digital Indonesia",
    text: "fitur kms desa digital katalog pencarian filter kategori detail inovasi direktori desa profil inovator pengajuan adopsi dashboard assessment riwayat notifikasi agregasi ranking chatbot sumber abstain",
    answer: "Fitur KMS: katalog inovasi dengan pencarian/filter, direktori desa dan inovator, pengajuan adopsi, dashboard per role, assessment dengan riwayat, notifikasi, agregasi/peringkat deterministik, dan chatbot RAG yang menampilkan sumber serta abstain bila tidak ada bukti.",
    href: "/",
    sensitivity: "public",
  },
  {
    id: "doc_peran_kms",
    collection: "documents",
    title: "Peran dalam KMS Desa Digital Indonesia",
    text: "empat peran peran inovator village desa admin kementerian hak akses inovator mengelola inovasi desa mengajukan adopsi admin moderasi analytics kementerian baca saja agregasi",
    answer: "Empat peran: INNOVATOR membuat dan mengelola inovasi; VILLAGE mengajukan adopsi dan menyimpan riwayat assessment; ADMIN memoderasi inovasi/klaim serta melihat analitik; KEMENTERIAN melihat ringkasan dan inovasi secara baca-saja.",
    href: "/register",
    sensitivity: "public",
  },
  {
    id: "doc_batasan",
    collection: "documents",
    title: "Batasan dan kebijakan chatbot KMS",
    text: "batasan cakupan chatbot abstain tidak ditemukan sumber keamanan data role privasi status pengajuan adopsi klaim admin desa pemilik inovator pemilik inovasi kementerian agregat bukan keputusan resmi hubungi admin",
    answer: "Chatbot hanya menjawab seputar data KMS dan dokumen pendukung. Detail pengajuan adopsi hanya untuk ADMIN, akun DESA pemilik pengajuan, dan INOVATOR pemilik inovasi; KEMENTERIAN hanya melihat agregat; publik tidak mendapat akses. Jika tidak ada sumber atau akses tidak sah, chatbot abstain dan tidak mengarang jawaban. Hubungi admin/pengelola KMS untuk data resmi.",
    href: "/",
    sensitivity: "public",
  },
];

/** Batas korpus: 2000 inovasi + direktori + klaim. */
const CORPUS_LIMIT = 2000;
/** Cache 30 detik untuk data publik; klaim TIDAK di-cache (statusnya cepat berubah). */
const CACHE_TTL_MS = 30_000;

interface PublicCorpus {
  innovationNodes: KnowledgeNode[];
  villageNodes: KnowledgeNode[];
  innovatorNodes: KnowledgeNode[];
  documents: KnowledgeNode[];
  innovations: Awaited<ReturnType<typeof listInnovations>>["items"];
  villages: Awaited<ReturnType<typeof listVillages>>;
  innovators: Awaited<ReturnType<typeof listInnovators>>;
  /** innovationId → innovatorId, untuk memetakan klaim ke pemilik inovasi. */
  innovatorByInnovation: Map<string, string>;
}

let cache: { at: number; corpus: PublicCorpus } | null = null;
let inflight: Promise<PublicCorpus> | null = null;

async function loadPublicCorpus(): Promise<PublicCorpus> {
  // Semua inovasi diambil agar pengajuan pada inovasi non-tayang tetap bisa
  // dipetakan ke inovator pemiliknya; node katalog tetap hanya yang PUBLISHED.
  const [allInnovations, villages, innovators] = await Promise.all([
    listInnovations({ publishedOnly: false, perPage: CORPUS_LIMIT }),
    listVillages(),
    listInnovators(),
  ]);
  const published = allInnovations.items.filter((i) => i.status === "PUBLISHED");

  const innovationNodes: KnowledgeNode[] = published.map((i) => {
    const benefits = asText(i.benefits);
    const technology = asText(i.technology);
    const problem = asText(i.problem);
    const text = [
      i.title, i.shortDescription, i.description, i.categoryName, i.innovatorName,
      benefits, technology, problem,
    ].filter(Boolean).join(" ");
    return {
      id: `innovation:${i.id}`,
      collection: "innovations",
      title: i.title,
      text,
      answer: [i.shortDescription, benefits ? `Manfaat: ${benefits}` : ""].filter(Boolean).join(" "),
      href: `/innovations/${i.slug}`,
      sensitivity: "public",
    };
  });

  const villageNodes: KnowledgeNode[] = villages.map((v) => {
    const r = v as Record<string, unknown>;
    const potential = asText(r.potential);
    const infrastructure = asText(r.infrastructure);
    const text = [
      v.name, v.regency, v.province, v.district, asText(r.description),
      "potensi", potential, infrastructure, asText(r.digitalReadiness),
    ].filter(Boolean).join(" ");
    return {
      id: `village:${v.id}`,
      collection: "villages",
      title: v.name,
      text,
      answer: [asText(r.description), potential ? `Potensi: ${potential}` : ""].filter(Boolean).join(" "),
      href: `/villages/${v.id}`,
      sensitivity: "public",
    };
  });

  const innovatorNodes: KnowledgeNode[] = innovators.map((n) => {
    const text = [n.name, n.organization, n.bio, n.location].filter(Boolean).join(" ");
    return {
      id: `innovator:${n.id}`,
      collection: "innovators",
      title: n.name,
      text,
      answer: [n.organization, n.bio, n.location].filter(Boolean).join(" — "),
      href: `/innovators/${n.id}`,
      sensitivity: "public",
    };
  });

  return {
    innovationNodes,
    villageNodes,
    innovatorNodes,
    documents: [...DOCUMENTS, ...EXTRA_DOCUMENTS],
    innovations: allInnovations.items,
    villages,
    innovators,
    innovatorByInnovation: new Map(allInnovations.items.map((i) => [i.id, i.innovatorId])),
  };
}

async function getPublicCorpus(): Promise<PublicCorpus> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.corpus;
  if (!inflight) {
    inflight = loadPublicCorpus()
      .then((corpus) => {
        cache = { at: Date.now(), corpus };
        return corpus;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

function claimNodes(
  claims: Awaited<ReturnType<typeof listClaims>>,
  innovatorByInnovation: Map<string, string>,
): KnowledgeNode[] {
  return claims.map((c) => {
    // Catatan moderator bersifat internal: jangan pernah masuk korpus yang
    // bisa dibaca role lain lewat chatbot.
    const text = ["pengajuan", "adopsi", c.innovationTitle, c.villageName, c.status, c.message].filter(Boolean).join(" ");
    return {
      id: `claim:${c.id}`,
      collection: "claims",
      title: `${c.villageName} → ${c.innovationTitle}`,
      text,
      answer: `Status: ${c.status}`,
      href: "/dashboard/claims",
      sensitivity: "claim",
      villageId: c.villageId,
      villageName: c.villageName,
      innovatorId: innovatorByInnovation.get(c.innovationId),
    };
  });
}

export interface KnowledgeData {
  nodes: KnowledgeNode[];
  innovations: PublicCorpus["innovations"];
  villages: PublicCorpus["villages"];
  innovators: PublicCorpus["innovators"];
  claims: Awaited<ReturnType<typeof listClaims>>;
}

/**
 * Satu loader untuk chat: data publik di-cache, klaim selalu dibaca segar.
 * Route tidak perlu mengulang query yang sama untuk agregasi.
 */
export async function loadKnowledgeData(): Promise<KnowledgeData> {
  const [corpus, claims] = await Promise.all([getPublicCorpus(), listClaims()]);
  return {
    nodes: [
      ...corpus.innovationNodes,
      ...corpus.villageNodes,
      ...corpus.innovatorNodes,
      ...claimNodes(claims, corpus.innovatorByInnovation),
      ...corpus.documents,
    ],
    innovations: corpus.innovations,
    villages: corpus.villages,
    innovators: corpus.innovators,
    claims,
  };
}

export async function buildKnowledgeNodes(): Promise<KnowledgeNode[]> {
  return (await loadKnowledgeData()).nodes;
}

/** Hanya untuk test: buang cache agar perubahan data langsung terlihat. */
export function resetKnowledgeCacheForTests(): void {
  cache = null;
  inflight = null;
}
