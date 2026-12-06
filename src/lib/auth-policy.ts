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

/**
 * Hanya izinkan path internal. Menolak `https://…`, `//host`, dan backslash
 * yang bisa dinormalisasi browser menjadi host lain.
 */
export function safeCallback(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value || !value.startsWith("/")) return fallback;
  if (value.includes("\\") || value.startsWith("//")) return fallback;
  return value;
}
