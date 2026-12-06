// Repository KMS — baca/tulis ke MongoDB (Prisma) bila DATABASE_URL ada,
// selain itu ke dataset seed in-memory (MODE DEMO, reset tiap restart).
// Semua business-rule (§32) dicek di sini + guard route, bukan di client.
import bcrypt from "bcryptjs";
import { ASSESSMENT_QUESTIONS, CATEGORIES, CLAIMS, INNOVATIONS, INNOVATORS, USERS, VILLAGES } from "@/data/seed-data";
import { claimFilterFor } from "@/lib/access";
import { duplicateClaimToRemove } from "@/lib/claims";
import { AppError, isInconsistentQueryResult, isPrismaError, logError } from "@/lib/errors";
import { parsePositiveInt } from "@/lib/query";
import { canTransitionClaim, canTransitionInnovation } from "@/lib/scoring";
import { isObjectId, slugify } from "@/lib/utils";

const normalizeEmail = (email: string) => String(email ?? "").trim().toLowerCase();

/**
 * Hash tiruan berbiaya sama dengan seed (cost 10). Dipakai verifyCredentials
 * untuk menyamakan waktu respons saat email tidak terdaftar.
 */
const DUMMY_PASSWORD_HASH = "$2b$10$K/ahDQmVLtvf8Wdt0Imy7O1qRqPMCBNPavALf7V45SOltVnvQUmqm";

export interface SessionUser { id: string; email: string; name: string; role: "INNOVATOR" | "VILLAGE" | "ADMIN" | "KEMENTERIAN"; innovatorId?: string; villageId?: string; }
export interface InnovationFull {
  id: string; title: string; slug: string; shortDescription: string; description: string;
  categoryId: string; categoryName: string; categorySlug: string;
  problem: string; solution: string; benefits: string; implementation: string;
  technology: string; requirements: string; estimatedCost: string; impact: string;
  image?: string; status: string; innovatorId: string; innovatorName: string; innovatorOrg: string;
  createdAt: string; updatedAt: string; publishedAt?: string; claimCount: number;
}
export interface ClaimFull {
  id: string; innovationId: string; innovationTitle: string; villageId: string; villageName: string;
  status: string; message: string; notes?: string; submittedAt: string; reviewedAt?: string;
}

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}`;
const now = () => new Date().toISOString();
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/**
 * "Adopsi" = klaim APPROVED. Satu inovasi dihitung sekali per desa, jadi dua
 * pengajuan dari desa yang sama tidak menaikkan angka.
 */
function countAdoptedVillages(claims: { villageId: string; status: string }[]): number {
  return new Set(claims.filter((c) => c.status === "APPROVED").map((c) => c.villageId)).size;
}
/** Sisi desa: jumlah inovasi unik yang sudah diadopsi (APPROVED). */
function countAdoptedInnovations(claims: { innovationId: string; status: string }[]): number {
  return new Set(claims.filter((c) => c.status === "APPROVED").map((c) => c.innovationId)).size;
}

const DEFAULT_PER_PAGE = 9;
// Korpus RAG boleh memuat sampai 2000 inovasi; route publik membatasi sendiri.
const MAX_PER_PAGE = 2000;

// ---------- in-memory build dari seed ----------
interface MemUser extends SessionUser { passwordHash: string; }
function buildMemory() {
  const users: MemUser[] = USERS.map((u, i) => ({
    id: `u_seed_${i}`, email: u.email, name: u.name, role: u.role,
    passwordHash: bcrypt.hashSync(u.password, 4),
  }));
  const innovators = INNOVATORS.map((s, i) => ({
    id: `n_seed_${i}`, userId: users.find((u) => u.email === s.userEmail)?.id ?? users[1].id,
    name: s.name, organization: s.organization, bio: s.bio, location: s.location, website: s.website,
    photo: undefined as string | undefined,
  }));
  innovators.forEach((n) => {
    const u = users.find((x) => x.id === n.userId);
    if (u && !u.innovatorId) u.innovatorId = n.id;
  });
  const villages = VILLAGES.map((s, i) => ({
    id: `v_seed_${i}`, userId: s.userEmail ? users.find((u) => u.email === s.userEmail)?.id : undefined,
    ...s, image: undefined as string | undefined, latitude: undefined as number | undefined, longitude: undefined as number | undefined,
    createdAt: now(), updatedAt: now(),
  }));
  villages.forEach((v) => {
    if (v.userId) { const u = users.find((x) => x.id === v.userId); if (u) u.villageId = v.id; }
  });
  const categories = CATEGORIES.map((c, i) => ({ id: `c_seed_${i}`, ...c }));
  const innovations = INNOVATIONS.map((s, i) => ({
    id: `i_seed_${i}`, ...s,
    categoryId: categories.find((c) => c.slug === s.categorySlug)?.id ?? categories[0].id,
    innovatorId: innovators.find((n) => n.name === s.innovatorName)?.id ?? innovators[0].id,
    image: undefined as string | undefined,
    createdAt: now(), updatedAt: now(), publishedAt: s.status === "PUBLISHED" ? now() : undefined as string | undefined,
  }));
  const claims: ClaimFull[] = CLAIMS.map((s, i) => ({
    id: `cl_seed_${i}`,
    innovationId: innovations.find((x) => x.slug === s.innovationSlug)?.id ?? innovations[0].id,
    innovationTitle: innovations.find((x) => x.slug === s.innovationSlug)?.title ?? "",
    villageId: villages.find((v) => v.name === s.villageName)?.id ?? villages[0].id,
    villageName: s.villageName, status: s.status, message: s.message, notes: s.notes,
    submittedAt: now(), reviewedAt: s.status === "PENDING" ? undefined : now(),
  }));
  const questions = ASSESSMENT_QUESTIONS.map((q, i) => ({ id: `q_seed_${i}`, ...q }));
  return { users, innovators, villages, categories, innovations, claims, questions, notifications: [] as { id: string; userId: string; type: string; title: string; body?: string; read: boolean; createdAt: string }[], audit: [] as { id: string; actorId?: string; action: string; entity: string; entityId?: string; createdAt: string }[], assessments: [] as { id: string; villageId?: string; villageName?: string; answers: { questionId: string; value: number }[]; score: number; level: string; recommendations: unknown; createdAt: string }[] };
}
type Mem = ReturnType<typeof buildMemory>;
let mem: Mem = buildMemory();
export const isDbMode = () => !!process.env.DATABASE_URL;

/** Hanya untuk test: bangun ulang dataset memori agar test tidak saling bocor. */
export function resetMemoryForTests(): void {
  if (process.env.NODE_ENV !== "test") throw new Error("resetMemoryForTests hanya boleh dipakai di test.");
  mem = buildMemory();
}

// Prisma lazy (client di-generate via `prisma generate`; aman bila belum ada → fallback memori)
export async function prisma() {
  if (!isDbMode()) return null;
  try {
    const { PrismaClient } = await import("@prisma/client");
    const g = globalThis as unknown as { __prisma?: InstanceType<typeof PrismaClient> };
    g.__prisma ??= new PrismaClient();
    return g.__prisma;
  } catch { return null; }
}
// Efek samping (audit/notifikasi) tidak boleh membatalkan mutasi utama, tetapi
// kegagalannya harus terlihat di log server — bukan ditelan diam-diam.
async function notify(userId: string | undefined, type: string, title: string, body?: string) {
  if (!userId) return;
  try {
    const p = await prisma();
    if (p) {
      await p.notification.create({ data: { userId, type, title, body } });
      return;
    }
    mem.notifications.unshift({ id: uid("nt"), userId, type, title, body, read: false, createdAt: now() });
  } catch (e) {
    logError("notify", e);
  }
}
async function audit(actorId: string | undefined, action: string, entity: string, entityId?: string) {
  try {
    const p = await prisma();
    if (p) {
      await p.auditLog.create({ data: { actorId: actorId ?? null, action, entity, entityId } });
      return;
    }
    mem.audit.unshift({ id: uid("au"), actorId, action, entity, entityId, createdAt: now() });
  } catch (e) {
    logError("audit", e);
  }
}

// ---------- users / auth ----------
export async function findUserByEmail(email: string): Promise<(SessionUser & { passwordHash?: string }) | null> {
  const normalized = normalizeEmail(email);
  const p = await prisma();
  if (p) {
    const u = await p.user.findUnique({ where: { email: normalized }, include: { innovator: true, villages: true } });
    if (!u) return null;
    return { id: u.id, email: u.email, name: u.name, role: u.role as SessionUser["role"], passwordHash: u.passwordHash ?? undefined, innovatorId: u.innovator?.id, villageId: u.villages[0]?.id };
  }
  const u = mem.users.find((x) => normalizeEmail(x.email) === normalized);
  return u ? clone({ id: u.id, email: u.email, name: u.name, role: u.role, passwordHash: u.passwordHash, innovatorId: u.innovatorId, villageId: u.villageId }) : null;
}
export async function findUserById(id: string): Promise<SessionUser | null> {
  const p = await prisma();
  if (p) {
    if (!isObjectId(id)) return null;
    const u = await p.user.findUnique({ where: { id }, include: { innovator: true, villages: true } });
    if (!u) return null;
    return { id: u.id, email: u.email, name: u.name, role: u.role as SessionUser["role"], innovatorId: u.innovator?.id, villageId: u.villages[0]?.id };
  }
  const u = mem.users.find((x) => x.id === id);
  return u ? clone({ id: u.id, email: u.email, name: u.name, role: u.role, innovatorId: u.innovatorId, villageId: u.villageId }) : null;
}
export async function verifyCredentials(email: string, password: string) {
  const u = await findUserByEmail(email);
  // Selalu jalankan bcrypt, termasuk saat email tidak ada, agar waktu respons
  // tidak membedakan "email terdaftar" dari "tidak terdaftar".
  const ok = await bcrypt.compare(password, u?.passwordHash ?? DUMMY_PASSWORD_HASH);
  if (!u?.passwordHash || !ok) return null;
  const { passwordHash, ...safe } = u;
  void passwordHash;
  return safe as SessionUser;
}
export async function registerUser(name: string, email: string, password: string, role: "INNOVATOR" | "VILLAGE"): Promise<SessionUser> {
  const normalized = normalizeEmail(email);
  // Cek awal hanya untuk pesan cepat; keputusan akhir tetap dari unique index
  // (P2002) agar dua pendaftaran bersamaan tidak menghasilkan akun ganda.
  if (await findUserByEmail(normalized)) throw new AppError("Email sudah terdaftar.");
  const hash = await bcrypt.hash(password, 10);
  const p = await prisma();
  if (p) {
    let u;
    try {
      u = await p.user.create({ data: { email: normalized, name, role: role as "INNOVATOR" | "VILLAGE", passwordHash: hash } });
    } catch (e) {
      if (isPrismaError(e, "P2002")) throw new AppError("Email sudah terdaftar.");
      throw e;
    }
    try {
      let session: SessionUser;
      if (role === "INNOVATOR") {
        const inv = await p.innovator.create({ data: { userId: u.id, name } });
        session = { id: u.id, email: normalized, name, role, innovatorId: inv.id };
      } else {
        const vil = await p.village.create({ data: { userId: u.id, name: `Desa ${name}`, province: "Jawa Barat", regency: "-", district: "-" } });
        session = { id: u.id, email: normalized, name, role, villageId: vil.id };
      }
      await audit(u.id, "REGISTER", "User", u.id);
      return session;
    } catch (e) {
      // Jangan tinggalkan akun tanpa profil bila pembuatan profil gagal.
      await p.user.delete({ where: { id: u.id } }).catch(() => null);
      throw e;
    }
  }
  if (mem.users.some((x) => normalizeEmail(x.email) === normalized)) throw new AppError("Email sudah terdaftar.");
  const id = uid("u");
  mem.users.push({ id, email: normalized, name, role, passwordHash: hash });
  await audit(id, "REGISTER", "User", id);
  if (role === "INNOVATOR") {
    const nid = uid("n");
    mem.innovators.push({ id: nid, userId: id, name, organization: "", bio: "", location: "", website: undefined, photo: undefined });
    mem.users.find((x) => x.id === id)!.innovatorId = nid;
    return { id, email: normalized, name, role, innovatorId: nid };
  }
  const vid = uid("v");
  mem.villages.push({ id: vid, userId: id, name: `Desa ${name}`, province: "Jawa Barat", regency: "-", district: "-", description: "", population: 0, potential: [], infrastructure: [], digitalReadiness: "LOW", image: undefined, latitude: undefined, longitude: undefined, createdAt: now(), updatedAt: now() });
  mem.users.find((x) => x.id === id)!.villageId = vid;
  return { id, email: normalized, name, role, villageId: vid };
}

// ---------- innovations ----------
function toFull(i: Mem["innovations"][number]): InnovationFull {
  const cat = mem.categories.find((c) => c.id === i.categoryId);
  const inv = mem.innovators.find((n) => n.id === i.innovatorId);
  return {
    ...clone(i),
    categoryName: cat?.name ?? "Tanpa kategori",
    categorySlug: cat?.slug ?? "",
    innovatorName: inv?.name ?? "Tanpa inovator",
    innovatorOrg: inv?.organization ?? "",
    claimCount: countAdoptedVillages(mem.claims.filter((c) => c.innovationId === i.id)),
  };
}

interface DbInnovationRow {
  id: string; title: string; slug: string; shortDescription: string; description: string;
  categoryId: string; category?: { name: string; slug: string } | null;
  problem: string | null; solution: string | null; benefits: string | null; implementation: string | null;
  technology: string | null; requirements: string | null; estimatedCost: string | null; impact: string | null;
  status: string; innovatorId: string; innovator?: { name: string; organization: string | null } | null;
  createdAt: Date; updatedAt: Date; publishedAt: Date | null;
  claims?: { villageId: string }[];
  _count?: { claims: number };
}
/**
 * Mapper Prisma → DTO. Relasi boleh hilang (data yatim): tampilkan label
 * netral alih-alih melempar error ke halaman.
 */
export function mapDbInnovation(i: DbInnovationRow): InnovationFull {
  return {
    id: i.id, title: i.title, slug: i.slug, shortDescription: i.shortDescription, description: i.description,
    categoryId: i.categoryId, categoryName: i.category?.name ?? "Tanpa kategori", categorySlug: i.category?.slug ?? "",
    problem: i.problem ?? "", solution: i.solution ?? "", benefits: i.benefits ?? "", implementation: i.implementation ?? "",
    technology: i.technology ?? "", requirements: i.requirements ?? "", estimatedCost: i.estimatedCost ?? "", impact: i.impact ?? "",
    status: i.status, innovatorId: i.innovatorId, innovatorName: i.innovator?.name ?? "Tanpa inovator", innovatorOrg: i.innovator?.organization ?? "",
    createdAt: i.createdAt.toISOString(), updatedAt: i.updatedAt.toISOString(), publishedAt: i.publishedAt?.toISOString(),
    claimCount: i.claims ? new Set(i.claims.map((c) => c.villageId)).size : i._count?.claims ?? 0,
  };
}
export interface InnovationQuery { q?: string; category?: string; status?: string; mine?: string; sort?: string; page?: number; perPage?: number; publishedOnly?: boolean; }

type PrismaLike = NonNullable<Awaited<ReturnType<typeof prisma>>>;

/**
 * Lengkapi baris inovasi yang dibaca tanpa `include` (relasi wajib yatim).
 * Label dicari terpisah dan adopsi dihitung dari klaim APPROVED.
 */
async function hydrateInnovationRows(p: PrismaLike, rows: DbInnovationRow[]): Promise<InnovationFull[]> {
  const [categories, innovators, adopted] = await Promise.all([
    p.category.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.categoryId))] } } }),
    p.innovator.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.innovatorId))] } } }),
    p.claim.findMany({ where: { innovationId: { in: rows.map((r) => r.id) }, status: "APPROVED" }, select: { innovationId: true, villageId: true } }),
  ]);
  const catById = new Map(categories.map((c) => [c.id, c]));
  const invById = new Map(innovators.map((n) => [n.id, n]));
  return rows.map((r) => mapDbInnovation({
    ...r,
    category: catById.get(r.categoryId) ?? null,
    innovator: invById.get(r.innovatorId) ?? null,
    claims: adopted.filter((c) => c.innovationId === r.id),
  }));
}

export async function listInnovations(query: InnovationQuery = {}) {
  // `mine` wajib berisi id: undefined/kosong pernah berarti "semua inovasi".
  if ("mine" in query && (typeof query.mine !== "string" || !query.mine)) {
    throw new AppError("Parameter mine wajib berisi id inovator.", 400);
  }
  const p = await prisma();
  if (p) {
    const where: Record<string, unknown> = {};
    if (query.publishedOnly) where.status = "PUBLISHED";
    if (query.status) where.status = query.status;
    if (query.mine) where.innovatorId = query.mine;
    if (query.category) where.category = { slug: query.category };
    if (query.q) where.OR = [
      { title: { contains: query.q, mode: "insensitive" } },
      { description: { contains: query.q, mode: "insensitive" } },
      { shortDescription: { contains: query.q, mode: "insensitive" } },
      { innovator: { is: { name: { contains: query.q, mode: "insensitive" } } } },
      { category: { is: { name: { contains: query.q, mode: "insensitive" } } } },
    ];
    const orderBy = query.sort === "oldest"
      ? [{ createdAt: "asc" as const }, { id: "asc" as const }]
      : query.sort === "title"
        ? [{ title: "asc" as const }, { id: "asc" as const }]
        : [{ createdAt: "desc" as const }, { id: "asc" as const }];
    const page = parsePositiveInt(query.page, 1, 10_000);
    const perPage = parsePositiveInt(query.perPage, DEFAULT_PER_PAGE, MAX_PER_PAGE);
    try {
      const [total, rows] = await Promise.all([
        p.innovation.count({ where }), p.innovation.findMany({ where, orderBy, skip: (page - 1) * perPage, take: perPage, include: { category: true, innovator: true, claims: { where: { status: "APPROVED" }, select: { villageId: true } } } }),
      ]);
      return { items: rows.map(mapDbInnovation), total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) };
    } catch (e) {
      // Relasi wajib yatim membuat `include` melempar. Jangan kosongkan halaman:
      // ulangi tanpa include, lalu isi label netral lewat lookup terpisah.
      if (!isInconsistentQueryResult(e)) throw e;
      logError("innovations:orphan", e);
      const [total, rows] = await Promise.all([
        p.innovation.count({ where }),
        p.innovation.findMany({ where, orderBy, skip: (page - 1) * perPage, take: perPage }),
      ]);
      const items = await hydrateInnovationRows(p, rows as unknown as DbInnovationRow[]);
      return { items, total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) };
    }
  }
  let items = mem.innovations.map(toFull);
  if (query.publishedOnly) items = items.filter((i) => i.status === "PUBLISHED");
  if (query.status) items = items.filter((i) => i.status === query.status);
  if (query.mine) items = items.filter((i) => i.innovatorId === query.mine);
  if (query.category) items = items.filter((i) => i.categorySlug === query.category);
  if (query.q) {
    const q = query.q.toLowerCase();
    items = items.filter((i) => `${i.title} ${i.description} ${i.shortDescription} ${i.innovatorName} ${i.categoryName}`.toLowerCase().includes(q));
  }
  items.sort((a, b) => {
    const byField = query.sort === "oldest"
      ? a.createdAt.localeCompare(b.createdAt)
      : query.sort === "title"
        ? a.title.localeCompare(b.title)
        : b.createdAt.localeCompare(a.createdAt);
    return byField !== 0 ? byField : a.id.localeCompare(b.id);
  });
  const page = parsePositiveInt(query.page, 1, 10_000);
  const perPage = parsePositiveInt(query.perPage, DEFAULT_PER_PAGE, MAX_PER_PAGE);
  const total = items.length;
  return { items: items.slice((page - 1) * perPage, page * perPage), total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) };
}
export async function getInnovation(slugOrId: string): Promise<InnovationFull | null> {
  const p = await prisma();
  if (p) {
    try {
      const i = await p.innovation.findFirst({ where: isObjectId(slugOrId) ? { OR: [{ slug: slugOrId }, { id: slugOrId }] } : { slug: slugOrId }, include: { category: true, innovator: true, claims: { where: { status: "APPROVED" }, select: { villageId: true } } } });
      return i ? mapDbInnovation(i) : null;
    } catch (e) {
      if (!isInconsistentQueryResult(e)) throw e;
      logError("innovation:orphan", e);
      return null;
    }
  }
  const i = mem.innovations.find((x) => x.slug === slugOrId || x.id === slugOrId);
  return i ? toFull(i) : null;
}
export async function createInnovation(user: SessionUser, input: { title: string; shortDescription: string; description: string; categoryId: string; problem?: string; solution?: string; benefits?: string; implementation?: string; technology?: string; requirements?: string; estimatedCost?: string; impact?: string }) {
  if (user.role !== "INNOVATOR" || !user.innovatorId) throw new AppError("Hanya INNOVATOR yang dapat membuat inovasi.", 403);
  const p = await prisma();
  const slugBase = slugify(input.title);
  if (p) {
    if (!isObjectId(input.categoryId)) throw new AppError("Kategori tidak ditemukan.");
    const category = await p.category.findUnique({ where: { id: input.categoryId } });
    if (!category) throw new AppError("Kategori tidak ditemukan.");
    const created = await p.innovation.create({ data: { ...input, slug: `${slugBase}-${Date.now().toString(36)}`, status: "DRAFT", innovatorId: user.innovatorId } });
    await audit(user.id, "CREATE", "Innovation", created.slug);
    await notify(user.id, "innovation_submitted", "Draf inovasi dibuat", input.title);
    return created.slug;
  }
  if (!mem.categories.some((c) => c.id === input.categoryId)) throw new AppError("Kategori tidak ditemukan.");
  const slug = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;
  mem.innovations.unshift({ id: uid("i"), slug, status: "DRAFT", innovatorId: user.innovatorId, image: undefined, createdAt: now(), updatedAt: now(), publishedAt: undefined, ...input } as Mem["innovations"][number]);
  await audit(user.id, "CREATE", "Innovation", slug);
  await notify(user.id, "innovation_submitted", "Draf inovasi dibuat", input.title);
  return slug;
}
const EDITABLE_STATUSES = new Set(["DRAFT", "REVISION_REQUIRED"]);
export async function updateInnovation(user: SessionUser, id: string, input: Partial<Parameters<typeof createInnovation>[1]>, newStatus?: string) {
  const touchesContent = Object.keys(input).length > 0;
  const p = await prisma();
  if (p) {
    const cur = await p.innovation.findUnique({ where: { id }, include: { innovator: true } });
    if (!cur) throw new AppError("Inovasi tidak ditemukan.");
    const owner = cur.innovator?.userId === user.id || user.role === "ADMIN";
    if (!owner) throw new AppError("Tidak berhak mengubah inovasi ini.", 403);
    if (touchesContent && user.role !== "ADMIN" && !EDITABLE_STATUSES.has(cur.status) && newStatus !== "DRAFT") {
      throw new AppError("Inovasi hanya dapat diubah saat berstatus Draf atau Revisi.");
    }
    if (input.categoryId) {
      if (!isObjectId(input.categoryId)) throw new AppError("Kategori tidak ditemukan.");
      const category = await p.category.findUnique({ where: { id: input.categoryId } });
      if (!category) throw new AppError("Kategori tidak ditemukan.");
    }
    if (newStatus && !canTransitionInnovation(cur.status, newStatus)) throw new AppError(`Transisi ${cur.status} → ${newStatus} tidak diizinkan.`);
    if (newStatus && user.role !== "ADMIN" && !["SUBMITTED", "DRAFT"].includes(newStatus)) throw new AppError("Hanya ADMIN yang dapat mempublish/meninjau.", 403);
    const data: Record<string, unknown> = { ...input };
    if (newStatus) {
      data.status = newStatus;
      if (newStatus === "PUBLISHED") data.publishedAt = new Date();
      // Optimistic lock: hanya berlaku bila status masih sama dengan yang dibaca.
      const changed = await p.innovation.updateMany({ where: { id, status: cur.status }, data });
      if (changed.count !== 1) throw new AppError("Status inovasi sudah berubah. Muat ulang halaman.", 409);
    } else {
      await p.innovation.update({ where: { id }, data });
    }
    if (newStatus) await notify(cur.innovator?.userId, "innovation_status", `Status inovasi: ${newStatus}`, cur.title);
    await audit(user.id, newStatus ? `STATUS_${newStatus}` : "UPDATE", "Innovation", id);
    return;
  }
  const i = mem.innovations.find((x) => x.id === id);
  if (!i) throw new AppError("Inovasi tidak ditemukan.");
  const innovator = mem.innovators.find((n) => n.id === i.innovatorId);
  if (innovator?.userId !== user.id && user.role !== "ADMIN") throw new AppError("Tidak berhak mengubah inovasi ini.", 403);
  if (touchesContent && user.role !== "ADMIN" && !EDITABLE_STATUSES.has(i.status) && newStatus !== "DRAFT") {
    throw new AppError("Inovasi hanya dapat diubah saat berstatus Draf atau Revisi.");
  }
  if (input.categoryId && !mem.categories.some((c) => c.id === input.categoryId)) throw new AppError("Kategori tidak ditemukan.");
  if (newStatus) {
    const expected = i.status;
    if (!canTransitionInnovation(expected, newStatus)) throw new AppError(`Transisi ${expected} → ${newStatus} tidak diizinkan.`);
    if (user.role !== "ADMIN" && !["SUBMITTED", "DRAFT"].includes(newStatus)) throw new AppError("Hanya ADMIN yang dapat mempublish/meninjau.", 403);
    const fresh = mem.innovations.find((x) => x.id === id);
    if (!fresh || fresh.status !== expected) throw new AppError("Status inovasi sudah berubah. Muat ulang halaman.", 409);
    fresh.status = newStatus as Mem["innovations"][number]["status"];
    if (newStatus === "PUBLISHED") fresh.publishedAt = now();
    const ownerUser = mem.users.find((u) => u.id === innovator?.userId);
    await notify(ownerUser?.id, "innovation_status", `Status inovasi: ${newStatus}`, fresh.title);
  }
  Object.assign(i, input, { updatedAt: now() });
  await audit(user.id, newStatus ? `STATUS_${newStatus}` : "UPDATE", "Innovation", id);
}

// ---------- villages / innovators ----------
export async function listVillages(q?: string) {
  const p = await prisma();
  if (p) {
    const rows = await p.village.findMany({ where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { regency: { contains: q, mode: "insensitive" } }, { province: { contains: q, mode: "insensitive" } }] } : undefined, orderBy: { name: "asc" }, include: { claims: { where: { status: "APPROVED" }, select: { innovationId: true } } } });
    return rows.map((v) => ({
      id: v.id, name: v.name, province: v.province, regency: v.regency, district: v.district,
      description: v.description, population: v.population, potential: v.potential, infrastructure: v.infrastructure,
      digitalReadiness: v.digitalReadiness, image: v.image,
      claimCount: new Set(v.claims.map((c) => c.innovationId)).size,
      createdAt: v.createdAt.toISOString(), updatedAt: v.updatedAt.toISOString(),
    }));
  }
  const query = (q ?? "").toLowerCase();
  return clone(mem.villages
    .filter((v) => !query || `${v.name} ${v.regency} ${v.province}`.toLowerCase().includes(query))
    .map((v) => ({
      id: v.id, name: v.name, province: v.province, regency: v.regency, district: v.district,
      description: v.description, population: v.population, potential: v.potential, infrastructure: v.infrastructure,
      digitalReadiness: v.digitalReadiness, image: v.image,
      claimCount: countAdoptedInnovations(mem.claims.filter((c) => c.villageId === v.id)),
    })));
}
export async function getVillage(id: string) {
  const p = await prisma();
  if (p) {
    if (!isObjectId(id)) return null;
    const v = await p.village.findUnique({ where: { id }, include: { claims: { include: { innovation: true } } } });
    if (!v) return null;
    return {
      id: v.id, name: v.name, province: v.province, regency: v.regency, district: v.district,
      description: v.description, population: v.population, potential: v.potential, infrastructure: v.infrastructure,
      digitalReadiness: v.digitalReadiness, image: v.image,
      claimCount: countAdoptedInnovations(v.claims),
      createdAt: v.createdAt.toISOString(), updatedAt: v.updatedAt.toISOString(),
      claims: v.claims.map((c) => ({ id: c.id, innovationTitle: c.innovation?.title ?? "Inovasi tidak ditemukan", status: c.status, submittedAt: c.submittedAt.toISOString() })),
    };
  }
  const v = mem.villages.find((x) => x.id === id);
  if (!v) return null;
  return clone({
    id: v.id, name: v.name, province: v.province, regency: v.regency, district: v.district,
    description: v.description, population: v.population, potential: v.potential, infrastructure: v.infrastructure,
    digitalReadiness: v.digitalReadiness, image: v.image,
    claimCount: countAdoptedInnovations(mem.claims.filter((c) => c.villageId === v.id)),
    claims: mem.claims.filter((c) => c.villageId === v.id).map((c) => ({ id: c.id, innovationTitle: c.innovationTitle, status: c.status, submittedAt: c.submittedAt })),
  });
}
export async function listInnovators() {
  const p = await prisma();
  if (p) {
    const rows = await p.innovator.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { innovations: { where: { status: "PUBLISHED" } } } } } });
    return rows.map((r) => ({
      id: r.id, name: r.name, organization: r.organization, bio: r.bio, location: r.location,
      website: r.website, photo: r.photo, innovationCount: r._count.innovations,
    }));
  }
  return clone(mem.innovators.map((n) => ({
    id: n.id, name: n.name, organization: n.organization, bio: n.bio, location: n.location,
    website: n.website, photo: n.photo,
    innovationCount: mem.innovations.filter((i) => i.innovatorId === n.id && i.status === "PUBLISHED").length,
  })));
}
export async function getInnovator(id: string) {
  const p = await prisma();
  if (p) {
    if (!isObjectId(id)) return null;
    const n = await p.innovator.findUnique({ where: { id }, include: { innovations: { where: { status: "PUBLISHED" }, include: { category: true } } } });
    if (!n) return null;
    return {
      id: n.id, name: n.name, organization: n.organization, bio: n.bio, location: n.location,
      website: n.website, photo: n.photo,
      innovationCount: n.innovations.length,
      innovations: n.innovations.map((i) => ({ id: i.id, title: i.title, slug: i.slug, shortDescription: i.shortDescription, categoryName: i.category?.name ?? "Tanpa kategori" })),
    };
  }
  const n = mem.innovators.find((x) => x.id === id);
  if (!n) return null;
  const pubs = mem.innovations.filter((i) => i.innovatorId === id && i.status === "PUBLISHED").map(toFull);
  return clone({
    id: n.id, name: n.name, organization: n.organization, bio: n.bio, location: n.location,
    website: n.website, photo: n.photo,
    innovationCount: pubs.length,
    innovations: pubs,
  });
}
export async function listCategories() {
  const p = await prisma();
  if (p) return p.category.findMany({ orderBy: { name: "asc" } });
  return clone(mem.categories);
}
export async function listQuestions() {
  const p = await prisma();
  if (p) return (await p.assessmentQuestion.findMany({ orderBy: { order: "asc" } })).map((q) => ({ id: q.id, category: q.category, text: q.text, weight: q.weight, order: q.order }));
  return clone(mem.questions);
}

// ---------- assessment ----------
export interface AssessmentSummary {
  id: string; villageId?: string; villageName?: string; score: number; level: string; createdAt: string;
}
export async function saveAssessment(
  user: SessionUser | null,
  input: { villageName?: string; answers: { questionId: string; value: number }[]; result: { totalScore: number; level: string; recommendations: unknown } },
): Promise<{ id: string }> {
  const p = await prisma();
  if (p) {
    const created = await p.assessmentResult.create({
      data: {
        villageId: user?.villageId,
        villageName: input.villageName,
        answers: input.answers,
        score: input.result.totalScore,
        level: input.result.level,
        recommendations: input.result.recommendations as object,
      },
    });
    return { id: created.id };
  }
  const id = uid("as");
  mem.assessments.unshift({
    id, villageId: user?.villageId, villageName: input.villageName,
    answers: clone(input.answers), score: input.result.totalScore, level: input.result.level,
    recommendations: clone(input.result.recommendations), createdAt: now(),
  });
  return { id };
}
export async function listAssessments(villageId: string, limit = 10): Promise<AssessmentSummary[]> {
  // Fail-closed: tanpa villageId tidak ada yang dikembalikan, bukan semua data.
  if (!villageId) return [];
  const p = await prisma();
  if (p) {
    const rows = await p.assessmentResult.findMany({ where: { villageId }, orderBy: { createdAt: "desc" }, take: limit });
    return rows.map((r) => ({ id: r.id, villageId: r.villageId ?? undefined, villageName: r.villageName ?? undefined, score: r.score, level: r.level, createdAt: r.createdAt.toISOString() }));
  }
  return clone(mem.assessments
    .filter((a) => a.villageId === villageId)
    .slice(0, limit)
    .map((a) => ({ id: a.id, villageId: a.villageId, villageName: a.villageName, score: a.score, level: a.level, createdAt: a.createdAt })));
}

// ---------- claims ----------
export async function createClaim(user: SessionUser, innovationId: string, message: string) {
  if (user.role !== "VILLAGE" || !user.villageId) throw new AppError("Hanya akun DESA yang dapat mengajukan adopsi.", 403);
  const p = await prisma();
  if (p) {
    if (!isObjectId(innovationId)) throw new AppError("Inovasi tidak ditemukan.");
    const innovation = await p.innovation.findUnique({ where: { id: innovationId } });
    if (!innovation) throw new AppError("Inovasi tidak ditemukan.");
    if (innovation.status !== "PUBLISHED") throw new AppError("Inovasi belum tersedia untuk adopsi.");
    const approved = await p.claim.findFirst({ where: { innovationId, villageId: user.villageId, status: "APPROVED" } });
    if (approved) throw new AppError("Desa ini sudah mengadopsi inovasi tersebut.");
    const dup = await p.claim.findFirst({ where: { innovationId, villageId: user.villageId, status: { in: ["PENDING", "REVIEWING"] } } });
    if (dup) throw new AppError("Pengajuan untuk inovasi ini masih aktif.");
    const c = await p.claim.create({ data: { innovationId, villageId: user.villageId, message } });
    // Dua request bersamaan bisa sama-sama lolos pengecekan di atas. Setelah
    // create, hitung ulang klaim aktif: yang kalah balapan menghapus dirinya.
    const active = await p.claim.findMany({
      where: { innovationId, villageId: user.villageId, status: { in: ["PENDING", "REVIEWING"] } },
      orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
      select: { id: true },
    });
    if (duplicateClaimToRemove(active.map((x) => x.id), c.id)) {
      await p.claim.delete({ where: { id: c.id } });
      throw new AppError("Pengajuan untuk inovasi ini masih aktif.", 409);
    }
    const [village, admins] = await Promise.all([
      p.village.findUnique({ where: { id: user.villageId } }),
      p.user.findMany({ where: { role: "ADMIN" }, select: { id: true } }),
    ]);
    await audit(user.id, "CREATE", "Claim", c.id);
    for (const a of admins) {
      await notify(a.id, "claim_submitted", "Pengajuan adopsi baru", `${village?.name ?? "Desa"} → ${innovation.title}`);
    }
    return c.id;
  }
  const innovation = mem.innovations.find((i) => i.id === innovationId);
  if (!innovation) throw new AppError("Inovasi tidak ditemukan.");
  if (innovation.status !== "PUBLISHED") throw new AppError("Inovasi belum tersedia untuk adopsi.");
  if (mem.claims.some((c) => c.innovationId === innovationId && c.villageId === user.villageId && c.status === "APPROVED")) {
    throw new AppError("Desa ini sudah mengadopsi inovasi tersebut.");
  }
  const dup = mem.claims.find((c) => c.innovationId === innovationId && c.villageId === user.villageId && ["PENDING", "REVIEWING"].includes(c.status));
  if (dup) throw new AppError("Pengajuan untuk inovasi ini masih aktif.");
  const village = mem.villages.find((v) => v.id === user.villageId)!;
  const id = uid("cl");
  mem.claims.unshift({ id, innovationId, innovationTitle: innovation.title, villageId: village.id, villageName: village.name, status: "PENDING", message, submittedAt: now() });
  await audit(user.id, "CREATE", "Claim", id);
  const admins = mem.users.filter((u) => u.role === "ADMIN");
  for (const a of admins) {
    await notify(a.id, "claim_submitted", "Pengajuan adopsi baru", `${village.name} → ${innovation.title}`);
  }
  return id;
}
export async function listClaims(filter: { villageId?: string; status?: string; innovatorId?: string } = {}) {
  // Fail-closed: parameter yang ada tapi kosong tidak boleh berarti "semua".
  if (filter.villageId === "" || filter.status === "" || filter.innovatorId === "") return [];
  const p = await prisma();
  if (p) {
    const where = {
      ...(filter.villageId ? { villageId: filter.villageId } : {}),
      ...(filter.status ? { status: filter.status as "PENDING" } : {}),
      ...(filter.innovatorId ? { innovation: { is: { innovatorId: filter.innovatorId } } } : {}),
    };
    try {
      const rows = await p.claim.findMany({
        where,
        orderBy: { submittedAt: "desc" },
        include: { innovation: true, village: true },
      });
      return rows.map((c) => ({ id: c.id, innovationId: c.innovationId, innovationTitle: c.innovation?.title ?? "Inovasi tidak ditemukan", villageId: c.villageId, villageName: c.village?.name ?? "Desa tidak ditemukan", status: c.status, message: c.message, notes: c.notes ?? undefined, submittedAt: c.submittedAt.toISOString(), reviewedAt: c.reviewedAt?.toISOString() }));
    } catch (e) {
      // Relasi wajib yatim: ulangi tanpa include dan isi judul/nama lewat
      // lookup terpisah, jangan kosongkan seluruh daftar.
      if (!isInconsistentQueryResult(e)) throw e;
      logError("claims:orphan", e);
      const rows = await p.claim.findMany({ where, orderBy: { submittedAt: "desc" } });
      const [innovations, villages] = await Promise.all([
        p.innovation.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.innovationId))] } }, select: { id: true, title: true } }),
        p.village.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.villageId))] } }, select: { id: true, name: true } }),
      ]);
      const titleById = new Map(innovations.map((i) => [i.id, i.title]));
      const nameById = new Map(villages.map((v) => [v.id, v.name]));
      return rows.map((c) => ({ id: c.id, innovationId: c.innovationId, innovationTitle: titleById.get(c.innovationId) ?? "Inovasi tidak ditemukan", villageId: c.villageId, villageName: nameById.get(c.villageId) ?? "Desa tidak ditemukan", status: c.status, message: c.message, notes: c.notes ?? undefined, submittedAt: c.submittedAt.toISOString(), reviewedAt: c.reviewedAt?.toISOString() }));
    }
  }
  let items = mem.claims.map(clone);
  if (filter.villageId) items = items.filter((c) => c.villageId === filter.villageId);
  if (filter.status) items = items.filter((c) => c.status === filter.status);
  const innovatorId = filter.innovatorId;
  if (innovatorId) items = items.filter((c) => mem.innovations.find((i) => i.id === c.innovationId)?.innovatorId === innovatorId);
  return items;
}
/** Batas otorisasi baca klaim: scope selalu dari sesi, bukan dari query client. */
export async function listClaimsForUser(user: SessionUser, filter: { status?: string; villageId?: string } = {}) {
  const scope = claimFilterFor(user);
  if (scope.all) return listClaims({ status: filter.status, villageId: filter.villageId });
  if (!scope.villageId && !scope.innovatorId) return [];
  const items = await listClaims({ status: filter.status, villageId: scope.villageId, innovatorId: scope.innovatorId });
  // Catatan moderator adalah internal: hanya ADMIN dan desa pemilik yang boleh.
  return user.role === "INNOVATOR" ? items.map((c) => ({ ...c, notes: undefined })) : items;
}
export async function moderateClaim(user: SessionUser, id: string, action: "REVIEWING" | "APPROVED" | "REJECTED", notes?: string) {
  if (user.role !== "ADMIN") throw new AppError("Hanya ADMIN yang dapat memoderasi pengajuan.", 403);
  const p = await prisma();
  if (p) {
    const cur = await p.claim.findUnique({ where: { id }, include: { village: true, innovation: true } });
    if (!cur) throw new AppError("Claim tidak ditemukan.", 404);
    if (!canTransitionClaim(cur.status, action)) throw new AppError(`Transisi ${cur.status} → ${action} tidak diizinkan.`);
    // Bandingkan status lama di WHERE: dua admin yang menekan tombol bersamaan
    // tidak boleh sama-sama menang.
    const changed = await p.claim.updateMany({
      where: { id, status: cur.status },
      data: { status: action, notes, reviewedById: user.id, reviewedAt: new Date() },
    });
    if (changed.count !== 1) throw new AppError("Status pengajuan sudah berubah. Muat ulang halaman.", 409);
    await audit(user.id, `CLAIM_${action}`, "Claim", id);
    await notify(cur.village?.userId ?? undefined, "claim_status", `Pengajuan ${action}`, cur.innovation?.title ?? "Inovasi");
    return;
  }
  const c = mem.claims.find((x) => x.id === id);
  if (!c) throw new AppError("Claim tidak ditemukan.", 404);
  if (!canTransitionClaim(c.status, action)) throw new AppError(`Transisi ${c.status} → ${action} tidak diizinkan.`);
  const expected = c.status;
  const fresh = mem.claims.find((x) => x.id === id);
  if (!fresh || fresh.status !== expected) throw new AppError("Status pengajuan sudah berubah. Muat ulang halaman.", 409);
  fresh.status = action; fresh.notes = notes; fresh.reviewedAt = now();
  await audit(user.id, `CLAIM_${action}`, "Claim", id);
  const village = mem.villages.find((v) => v.id === fresh.villageId);
  const reqUser = mem.users.find((u) => u.id === village?.userId);
  await notify(reqUser?.id, "claim_status", `Pengajuan ${action}`, fresh.innovationTitle);
}
export async function cancelClaim(user: SessionUser, id: string) {
  const p = await prisma();
  if (p) {
    const cur = await p.claim.findUnique({ where: { id }, include: { village: true } });
    if (!cur) throw new AppError("Claim tidak ditemukan.", 404);
    if (user.role !== "ADMIN" && cur.village?.userId !== user.id) throw new AppError("Tidak berhak membatalkan.", 403);
    if (!canTransitionClaim(cur.status, "CANCELLED")) throw new AppError(`Transisi ${cur.status} → CANCELLED tidak diizinkan.`);
    const changed = await p.claim.updateMany({ where: { id, status: cur.status }, data: { status: "CANCELLED", reviewedAt: new Date() } });
    if (changed.count !== 1) throw new AppError("Status pengajuan sudah berubah. Muat ulang halaman.", 409);
    await audit(user.id, "CLAIM_CANCELLED", "Claim", id);
    return;
  }
  const c = mem.claims.find((x) => x.id === id);
  if (!c) throw new AppError("Claim tidak ditemukan.", 404);
  const village = mem.villages.find((v) => v.id === c.villageId);
  if (user.role !== "ADMIN" && village?.userId !== user.id) throw new AppError("Tidak berhak membatalkan.", 403);
  if (!canTransitionClaim(c.status, "CANCELLED")) throw new AppError(`Transisi ${c.status} → CANCELLED tidak diizinkan.`);
  const expected = c.status;
  const fresh = mem.claims.find((x) => x.id === id);
  if (!fresh || fresh.status !== expected) throw new AppError("Status pengajuan sudah berubah. Muat ulang halaman.", 409);
  fresh.status = "CANCELLED";
  fresh.reviewedAt = now();
  await audit(user.id, "CLAIM_CANCELLED", "Claim", id);
}

// ---------- dashboard / analytics / notifications ----------
export async function dashboardStats() {
  const p = await prisma();
  if (p) {
    const [villages, innovators, innovations, pendingSub, pendingClaims, published] = await Promise.all([
      p.village.count(), p.innovator.count(), p.innovation.count(),
      p.innovation.count({ where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } } }),
      p.claim.count({ where: { status: { in: ["PENDING", "REVIEWING"] } } }),
      p.innovation.count({ where: { status: "PUBLISHED" } }),
    ]);
    return { villages, innovators, innovations, pendingSub, pendingClaims, published };
  }
  return {
    villages: mem.villages.length, innovators: mem.innovators.length, innovations: mem.innovations.length,
    pendingSub: mem.innovations.filter((i) => ["SUBMITTED", "UNDER_REVIEW"].includes(i.status)).length,
    pendingClaims: mem.claims.filter((c) => ["PENDING", "REVIEWING"].includes(c.status)).length,
    published: mem.innovations.filter((i) => i.status === "PUBLISHED").length,
  };
}
export async function analytics() {
  const p = await prisma();
  if (p) {
    const [byCat, byStatus, claims] = await Promise.all([
      p.innovation.groupBy({ by: ["categoryId"], _count: true }),
      p.innovation.groupBy({ by: ["status"], _count: true }),
      p.claim.groupBy({ by: ["status"], _count: true }),
    ]);
    const cats = await p.category.findMany();
    const catName = Object.fromEntries(cats.map((c) => [c.id, c.name]));
    return {
      byCategory: byCat.map((r) => ({ name: catName[r.categoryId] ?? "?", count: r._count })),
      byStatus: byStatus.map((r) => ({ name: r.status, count: r._count })),
      claims: claims.map((r) => ({ name: r.status, count: r._count })),
    };
  }
  const byCategory = mem.categories.map((c) => ({ name: c.name, count: mem.innovations.filter((i) => i.categoryId === c.id).length })).filter((r) => r.count > 0);
  const countBy = (arr: string[]) => [...new Map(arr.map((s) => [s, arr.filter((x) => x === s).length])).entries()].map(([name, count]) => ({ name, count }));
  return { byCategory, byStatus: countBy(mem.innovations.map((i) => i.status)), claims: countBy(mem.claims.map((c) => c.status)) };
}
export async function userNotifications(userId: string) {
  const p = await prisma();
  if (p) {
    const rows = await p.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 20 }).catch(() => []);
    return rows.map((n) => ({ id: n.id, type: n.type, title: n.title, body: n.body ?? undefined, read: n.read, createdAt: n.createdAt.toISOString() }));
  }
  return clone(mem.notifications.filter((n) => n.userId === userId).slice(0, 20));
}
export async function markNotificationsRead(userId: string) {
  const p = await prisma();
  if (p) {
    await p.notification.updateMany({ where: { userId, read: false }, data: { read: true } }).catch(() => null);
    return;
  }
  mem.notifications.forEach((n) => { if (n.userId === userId) n.read = true; });
}
export async function recentActivity(limit = 8) {
  const p = await prisma();
  if (p) {
    const rows = await p.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: limit }).catch(() => []);
    return rows.map((r) => ({ id: r.id, actorId: r.actorId ?? undefined, action: r.action, entity: r.entity, entityId: r.entityId ?? undefined, createdAt: r.createdAt.toISOString() }));
  }
  return clone(mem.audit.slice(0, limit));
}
