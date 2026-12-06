/**
 * Kebijakan sesi/auth yang murni (tanpa I/O) supaya bisa diuji tanpa NextAuth.
 */
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;
export const SESSION_UPDATE_AGE_SECONDS = 15 * 60;
export const ROLE_REFRESH_MS = 5 * 60 * 1000;

/**
 * Google OAuth belum punya pemetaan User lokal (email Google ≠ akun KMS),
 * jadi hanya credentials yang boleh dipakai sampai pemetaan itu ada.
 */
export function isAllowedAuthProvider(provider: unknown): boolean {
  return provider === "credentials";
}

/** Token lama / tanpa cap waktu harus menyegarkan role dari database. */
export function shouldRefreshSessionUser(checkedAt: unknown, now = Date.now()): boolean {
  return typeof checkedAt !== "number" || !Number.isFinite(checkedAt) || now - checkedAt >= ROLE_REFRESH_MS;
}

export interface FreshSessionUser {
  role: string;
  innovatorId?: string;
  villageId?: string;
  name: string;
  email: string;
}

export interface SessionPatch {
  role: string | undefined;
  innovatorId: string | undefined;
  villageId: string | undefined;
  name?: string;
  email?: string;
}

/**
 * Patch klaim sesi dari hasil lookup user.
 * `null` = user TERBUKTI tidak ada → cabut role/id.
 * DB error TIDAK boleh dipetakan ke sini sebagai null: pemanggil harus
 * mempertahankan token apa adanya sampai maxAge.
 */
export function sessionPatch(fresh: FreshSessionUser | null): SessionPatch {
  if (!fresh) return { role: undefined, innovatorId: undefined, villageId: undefined };
  return { role: fresh.role, innovatorId: fresh.innovatorId, villageId: fresh.villageId, name: fresh.name, email: fresh.email };
}

/**
 * Hanya izinkan path internal. Menolak `https://…`, `//host`, backslash, dan
 * karakter kontrol (tab/newline/CR) yang bisa dinormalisasi browser menjadi
 * `//host`. Validasi akhir memakai URL parser: origin hasil resolusi harus
 * tetap origin tiruan, bukan host lain.
 */
export function safeCallback(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value || !value.startsWith("/")) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback;
  try {
    const url = new URL(value, "https://x.invalid");
    if (url.origin !== "https://x.invalid") return fallback;
  } catch {
    return fallback;
  }
  return value;
}
