// Limiter fixed-window in-memory untuk mode demo/self-host.
// Di serverless (Vercel) memori bersifat per instance, jadi ini best-effort:
// instance lain dan cold start punya hitungan sendiri. Untuk jaminan lintas
// instance, ganti dengan penyimpanan bersama (Redis/Upstash).
interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

/** Batas keras jumlah key agar Map tidak tumbuh tanpa batas. */
export const MAX_RATE_LIMIT_KEYS = 10_000;

/** Prune penuh paling sering sekali per menit; lookup tetap memeriksa expiry. */
const PRUNE_INTERVAL_MS = 60_000;
let lastPrunedAt = 0;

export interface RateLimitResult {
  ok: boolean;
  /** Detik sampai jendela berikutnya, untuk header Retry-After. */
  retryAfter: number;
}

function prune(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

function maybePrune(now: number): void {
  if (now - lastPrunedAt < PRUNE_INTERVAL_MS) return;
  prune(now);
  lastPrunedAt = now;
}

/** Buang key tertua (urutan insert) saat kapasitas penuh; O(1). */
function evictOldest(): void {
  const oldest = buckets.keys().next().value;
  if (oldest !== undefined) buckets.delete(oldest);
}

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
  maybePrune(now);
  const existing = buckets.get(key);
  // Jangan menunggu prune berkala: bucket yang sudah lewat jendela dianggap baru.
  if (existing && existing.resetAt <= now) buckets.delete(key);
  const bucket = buckets.get(key);
  if (!bucket) {
    if (buckets.size >= MAX_RATE_LIMIT_KEYS) evictOldest();
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  if (bucket.count >= limit) {
    return { ok: false, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  bucket.count += 1;
  return { ok: true, retryAfter: 0 };
}

/** Jumlah bucket aktif — untuk test dan observabilitas. */
export function rateLimitBucketCount(): number {
  return buckets.size;
}

/** IP klien. Utamakan x-real-ip yang diset proxy; x-forwarded-for jadi fallback. */
export function clientIp(req: Request): string {
  const real = req.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return "unknown";
}

/** Hanya untuk test: kosongkan semua bucket dan reset jadwal prune. */
export function resetRateLimits(): void {
  buckets.clear();
  lastPrunedAt = 0;
}
