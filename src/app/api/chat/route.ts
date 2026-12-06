import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { claimFilterFor } from "@/lib/access";
import { logError } from "@/lib/errors";
import { CROSS_ORIGIN_MESSAGE, isSameOrigin } from "@/lib/origin";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { aggregateAnswer } from "@/lib/aggregation";
import { buildKnowledgeNodes } from "@/server/rag-source";
import { listClaims, listInnovations, listInnovators, listVillages } from "@/server/store";
import {
  CHAT_DISCLAIMER,
  claimScopeNote,
  retrieve,
  roleFromSession,
  roleLabel,
  type ChatRole,
  type RagResult,
  type RagStatus,
} from "@/lib/rag";

interface HistoryItem { from?: string; text?: string }

export const dynamic = "force-dynamic";

const MAX_MESSAGE = 500;
const HISTORY_LIMIT = 6;
const HISTORY_TEXT_MAX = 200;
const CHAT_LIMIT = 30;
const CHAT_WINDOW_MS = 60 * 1000;
const MAX_BODY_BYTES = 20 * 1024;

function fallback(
  role: ChatRole,
  status: RagStatus,
  reply: string,
  scopeNote?: string,
): RagResult {
  return {
    reply,
    status,
    abstained: true,
    sources: [],
    suggestions: ["Lihat katalog inovasi", "Cara adopsi inovasi?"],
    scopeNote,
    role,
    retrieval: {
      mode: "lexical-tfidf",
      threshold: 0.6,
      topK: 3,
      scanned: 0,
      byCollection: { innovations: 0, villages: 0, innovators: 0, claims: 0, documents: 0 },
    },
  };
}

function toJson(result: RagResult, userId?: string | null) {
  return {
    ...result,
    // `reply` dipertahankan untuk kompatibilitas; `answer` mengikuti kontrak laporan.
    answer: result.reply,
    disclaimer: CHAT_DISCLAIMER,
    userId: userId ?? null,
  };
}

/**
 * Metadata sesi chatbot untuk header UI: siapa yang sedang bertanya dan
 * cakupan klaim apa yang berlaku. Role tetap dibaca dari sesi server.
 */
export async function GET() {
  const session = await auth().catch(() => null);
  const user = (session?.user ?? {}) as Record<string, unknown>;
  const role = roleFromSession(user.role as string | undefined);
  return NextResponse.json({
    role,
    label: roleLabel(role),
    claimScope: claimScopeNote({ role }),
    // Dipakai UI untuk membuang riwayat chat bila akun berganti di tab yang sama.
    userId: typeof user.id === "string" ? user.id : null,
    retrieval: { mode: "lexical-tfidf", threshold: 0.6, topK: 3 },
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!isSameOrigin(req.headers)) return NextResponse.json({ error: CROSS_ORIGIN_MESSAGE }, { status: 403 });
  const limit = rateLimit(`chat:${clientIp(req)}`, CHAT_LIMIT, CHAT_WINDOW_MS);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi sebentar." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }
  // Role SELALU berasal dari sesi server, tidak pernah dipercaya dari body client.
  const session = await auth().catch(() => null);
  const role = roleFromSession((session?.user as Record<string, unknown> | undefined)?.role as string | undefined);
  const sessionUser = (session?.user ?? {}) as Record<string, unknown>;
  const sessionUserId = typeof sessionUser.id === "string" ? sessionUser.id : null;

  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Permintaan terlalu besar." }, { status: 413 });
    }
    let body: { message?: string; history?: HistoryItem[] };
    try {
      body = JSON.parse(raw) as { message?: string; history?: HistoryItem[] };
    } catch {
      return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
    }
    const msg = (body.message ?? "").trim().slice(0, MAX_MESSAGE);
    if (!msg) {
      return NextResponse.json(
        toJson(fallback(role, "needs_clarification", "Silakan tulis pertanyaan seputar inovasi, desa, inovator, atau cara adopsi."), sessionUserId),
      );
    }

    const history = Array.isArray(body.history)
      ? body.history.slice(-HISTORY_LIMIT).map((h) => ({
          from: h?.from === "user" ? "user" : "bot",
          text: String(h?.text ?? "").slice(0, HISTORY_TEXT_MAX),
        }))
      : [];
    // Resolusi ringan untuk follow-up pendek memakai maksimal enam pesan terakhir.
    let effective = msg;
    if (msg.length < 25 && /\b(dan|lalu|manfaatnya|detail|itu|tersebut|nya)\b/i.test(msg)) {
      const prev = [...history].reverse().find((h) => h.from === "user" && typeof h.text === "string");
      if (prev?.text) effective = `${prev.text} ${msg}`;
    }

    const villageId = sessionUser.villageId as string | undefined;
    const innovatorId = sessionUser.innovatorId as string | undefined;

    const nodes = await buildKnowledgeNodes();
    // Agregasi/peringkat dijawab dari hitungan deterministik di server,
    // BUKAN dari LLM. Data diambil dengan batas 200 (seluruh katalog demo).
    const [ innov, villages, innovators, allClaims ] = await Promise.all([
      listInnovations({ publishedOnly: false, perPage: 2000 }),
      listVillages(),
      listInnovators(),
      listClaims(),
    ]);
    const innovationById = new Map(innov.items.map((i) => [i.id, i]));
    // Agregat klaim mengikuti scope role yang sama dengan detail klaim:
    // ADMIN semua, VILLAGE desanya, INNOVATOR inovasinya, KEMENTERIAN agregat
    // nasional tanpa detail, PUBLIC tidak mendapat data klaim.
    const scope = claimFilterFor({ role, villageId, innovatorId });
    const claimsForAggregate = role === "PUBLIC"
      ? []
      : role === "KEMENTERIAN"
        ? allClaims
        : scope.all
          ? allClaims
          : allClaims.filter((c) =>
              scope.villageId
                ? c.villageId === scope.villageId
                : scope.innovatorId
                  ? innovationById.get(c.innovationId)?.innovatorId === scope.innovatorId
                  : false,
            );
    const aggregate = aggregateAnswer(
      effective,
      {
        innovations: innov.items.map((i) => ({ title: i.title, slug: i.slug, categoryName: i.categoryName, status: i.status, claimCount: i.claimCount })),
        villages: villages.map((v) => ({ name: v.name })),
        innovators: innovators.map((n) => ({ name: n.name })),
        claims: claimsForAggregate.map((c) => ({ status: c.status, villageName: c.villageName, innovationTitle: c.innovationTitle })),
      },
      role,
    );
    if (aggregate) return NextResponse.json(toJson(aggregate, sessionUserId));

    const result = retrieve(
      {
        role,
        villageId,
        villageName: nodes.find((n) => n.id === `village:${villageId}`)?.title,
        innovatorId,
        innovatorName: nodes.find((n) => n.id === `innovator:${innovatorId}`)?.title,
      },
      effective,
      nodes,
    );

    return NextResponse.json(toJson(result, sessionUserId));
  } catch (e) {
    logError("chat", e);
    return NextResponse.json(
      toJson(fallback(role, "not_found", "Terjadi gangguan saat mengakses basis pengetahuan. Coba lagi sebentar atau buka katalog /innovations."), sessionUserId),
      { status: 500 },
    );
  }
}
