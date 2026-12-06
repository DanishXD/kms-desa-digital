/**
 * Parser parameter query yang aman. `?page=abc`, `?page=0`, dan angka raksasa
 * tidak boleh menghasilkan NaN/offset negatif ke database.
 */
export function parsePositiveInt(
  value: unknown,
  fallback: number,
  max = Number.MAX_SAFE_INTEGER,
): number {
  const raw = typeof value === "number" ? String(value) : typeof value === "string" ? value.trim() : "";
  if (!/^\d+$/.test(raw)) return fallback;
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n < 1) return fallback;
  return Math.min(n, max);
}
