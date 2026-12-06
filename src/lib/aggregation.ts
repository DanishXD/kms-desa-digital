// Agregasi/peringkat deterministik untuk chatbot.
// Sengaja TIDAK memakai LLM / text-to-SQL: hanya intent yang di-allowlist dan
// dihitung dari data yang sudah tervalidasi di server. Tidak ada angka rekaan.
import { claimScopeNote, type ChatRole, type RagResult, type RagSource } from "./rag";

export interface AggregateInnovation {
  title: string;
  slug: string;
  categoryName: string;
  status: string;
  claimCount: number;
}
export interface AggregateClaim {
  status: string;
  villageName: string;
  innovationTitle: string;
}
export interface AggregateData {
  innovations: AggregateInnovation[];
  villages: { name: string }[];
  innovators: { name: string }[];
  claims: AggregateClaim[];
}

const ID = {
  totalInnovations: /(berapa|jumlah|total).*(inovasi|innovation)|(inovasi|innovation).*(berapa|jumlah|total)/i,
  categories: /(kategori|category).*(terbanyak|peringkat|ranking|jumlah|sebaran)|(terbanyak|peringkat|ranking).*(kategori|category)/i,
  adoption: /(adopsi|klaim|claim).*(terbanyak|peringkat|ranking|top)|(inovasi|innovation).*(terbanyak|paling banyak|peringkat|ranking).*(adopsi|klaim|claim)/i,
  // Hanya pertanyaan hitungan/rekap. "Status pengajuan Desa X" sengaja tidak
  // masuk sini agar ditangani retrieval detail dengan filter role.
  claimStatus: /(jumlah|berapa|total|ringkasan|rekap|statistik).*(pengajuan|klaim|claim|adopsi)|(pengajuan|klaim|claim|adopsi).*(jumlah|berapa|total|ringkasan|rekap|statistik)/i,
  villages: /(berapa|jumlah|total).*(desa|village)|(desa|village).*(berapa|jumlah|total)/i,
  innovators: /(berapa|jumlah|total).*(inovator|innovator)|(inovator|innovator).*(berapa|jumlah|total)/i,
};

function source(title: string, href: string, snippet: string): RagSource {
  return { title, collection: "innovations", href, snippet, score: 1 };
}

/**
 * Mendeteksi nama desa/inovasi yang disebut eksplisit. Pertanyaan seperti
 * "berapa pengajuan Desa Petir" bukan rekap global: untuk role selain ADMIN
 * query dibiarkan ke retrieval detail agar filter akses dan scopeNote berlaku.
 */
function mentionedEntity(
  msg: string,
  data: AggregateData,
): { village?: string; innovation?: string } | null {
  const lower = msg.toLowerCase();
  const village = data.villages.map((v) => v.name).find((n) => n && lower.includes(n.toLowerCase()));
  const innovation = [...new Set(data.claims.map((c) => c.innovationTitle))]
    .find((n) => n && lower.includes(n.toLowerCase()));
  if (!village && !innovation) return null;
  return { village, innovation };
}

/**
 * Mengembalikan jawaban agregasi bila query cocok dengan intent yang diizinkan,
 * atau null bila bukan pertanyaan agregasi (dibiarkan ke pipeline RAG biasa).
 */
export function aggregateAnswer(
  query: string,
  data: AggregateData,
  role: ChatRole,
): RagResult | null {
  const msg = String(query ?? "").trim();
  if (!msg) return null;
  const published = data.innovations.filter((i) => i.status === "PUBLISHED");
  // Non-ADMIN tidak boleh melihat jumlah draf/belum tayang lewat metadata.
  const visibleInnovations = role === "ADMIN" ? data.innovations : published;
  const emptySources: RagSource[] = [];
  const base = (reply: string, sources: RagSource[] = emptySources): RagResult => ({
    reply,
    status: "found",
    abstained: false,
    sources,
    suggestions: ["Lihat katalog inovasi", "Bandingkan kategori", "Cara adopsi inovasi?"],
    role,
    retrieval: {
      mode: "deterministic-aggregate",
      threshold: 0,
      topK: 0,
      scanned: visibleInnovations.length + data.villages.length + data.innovators.length + data.claims.length,
      byCollection: {
        innovations: visibleInnovations.length,
        villages: data.villages.length,
        innovators: data.innovators.length,
        claims: data.claims.length,
        documents: 0,
      },
    },
  });

  if (ID.totalInnovations.test(msg)) {
    return base(
      `Saat ini ada ${published.length} inovasi yang tayang di katalog KMS${role === "ADMIN" && data.innovations.length > published.length ? ` (dari ${data.innovations.length} entri termasuk yang belum tayang)` : ""}. Angka ini dihitung langsung dari katalog saat permintaan, bukan dari LLM.`,
      [source("Katalog inovasi", "/innovations", "Daftar inovasi yang tayang.")],
    );
  }

  if (ID.categories.test(msg)) {
    const counts = new Map<string, number>();
    published.forEach((i) => counts.set(i.categoryName, (counts.get(i.categoryName) ?? 0) + 1));
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
    if (!rows.length) return null;
    return base(
      `Sebaran inovasi tayang per kategori (terbanyak): ${rows.map(([k, v]) => `${k} ${v}`).join(", ")}. Dihitung deterministik dari katalog.`,
      [source("Katalog per kategori", "/innovations", "Filter kategori pada katalog inovasi.")],
    );
  }

  if (ID.adoption.test(msg)) {
    const rows = [...published].sort((a, b) => b.claimCount - a.claimCount || a.title.localeCompare(b.title)).slice(0, 5);
    if (!rows.length) return null;
    return base(
      `Inovasi tayang dengan pengajuan adopsi terbanyak: ${rows.map((r) => `${r.title} (${r.claimCount})`).join(", ")}. Angka pengajuan dihitung dari data adopsi, bukan dari teks.`,
      rows.slice(0, 3).map((r) => source(r.title, `/innovations/${r.slug}`, `${r.claimCount} pengajuan adopsi.`)),
    );
  }

  if (ID.claimStatus.test(msg)) {
    if (role === "PUBLIC") {
      return {
        ...base(
          "Ringkasan pengajuan adopsi memerlukan akun. ADMIN melihat seluruh pengajuan; akun DESA melihat pengajuan desanya; akun INOVATOR melihat pengajuan pada inovasinya; KEMENTERIAN hanya melihat agregat. Masuk ke akun Anda atau buka katalog inovasi.",
          [source("Katalog inovasi", "/innovations", "Informasi publik tentang adopsi.")],
        ),
        status: "needs_permission",
        abstained: true,
        scopeNote: claimScopeNote({ role }),
      };
    }
    const mention = mentionedEntity(msg, data);
    // Nama desa/inovasi yang disebut spesifik bukan rekap. Role selain ADMIN
    // dialihkan ke retrieval detail supaya canAccess + scopeNote menolak atau
    // menampilkan data sesuai kepemilikan, bukan menghitung data yang ter-scope.
    if (mention && role !== "ADMIN") return null;
    const scopedClaims = mention
      ? data.claims.filter((c) =>
          (!mention.village || c.villageName.toLowerCase() === mention.village.toLowerCase()) &&
          (!mention.innovation || c.innovationTitle.toLowerCase() === mention.innovation.toLowerCase()),
        )
      : data.claims;
    const entityText = mention
      ? ` untuk ${[mention.village, mention.innovation].filter(Boolean).join(" / ")}`
      : "";
    const scopeText = (role === "ADMIN"
      ? "seluruh pengajuan"
      : role === "KEMENTERIAN"
        ? "agregat seluruh pengajuan (detail per pengajuan tidak ditampilkan)"
        : role === "VILLAGE"
          ? "pengajuan desa Anda"
          : "pengajuan pada inovasi Anda") + entityText;
    const counts = new Map<string, number>();
    scopedClaims.forEach((c) => counts.set(c.status, (counts.get(c.status) ?? 0) + 1));
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    if (!rows.length) {
      return {
        ...base(`Belum ada pengajuan adopsi dalam cakupan Anda (${scopeText}).`, []),
        scopeNote: claimScopeNote({ role }),
      };
    }
    const href = role === "ADMIN" ? "/admin" : role === "KEMENTERIAN" ? "/dashboard" : "/dashboard/claims";
    return {
      ...base(
        `Status ${scopeText} saat ini: ${rows.map(([k, v]) => `${k} ${v}`).join(", ")}. Total ${scopedClaims.length} pengajuan. Dihitung deterministik dari data adopsi.`,
        [source("Pengajuan adopsi", href, "Ringkasan pengajuan sesuai cakupan role.")],
      ),
      scopeNote: claimScopeNote({ role }),
    };
  }

  if (ID.villages.test(msg)) {
    return base(
      `KMS mencatat ${data.villages.length} profil desa. Angka ini dihitung dari direktori desa.`,
      [{ title: "Direktori desa", collection: "villages", href: "/villages", snippet: "Profil desa terdaftar.", score: 1 }],
    );
  }

  if (ID.innovators.test(msg)) {
    return base(
      `KMS mencatat ${data.innovators.length} profil inovator. Angka ini dihitung dari direktori inovator.`,
      [{ title: "Direktori inovator", collection: "innovators", href: "/innovators", snippet: "Profil inovator terdaftar.", score: 1 }],
    );
  }

  return null;
}
