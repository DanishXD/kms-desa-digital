/**
 * Bangun URL filter katalog. Setiap perubahan filter mereset halaman, dan URL
 * yang tidak berubah dikembalikan apa adanya supaya debounce pencarian tidak
 * memicu navigasi berulang dengan hasil identik.
 */
export function filterHref(
  pathname: string,
  current: URLSearchParams | string,
  patch: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams(typeof current === "string" ? current : current.toString());
  let changed = false;
  for (const [key, value] of Object.entries(patch)) {
    if (value) {
      if (params.get(key) !== value) {
        params.set(key, value);
        changed = true;
      }
    } else if (params.has(key)) {
      params.delete(key);
      changed = true;
    }
  }
  if (changed) params.delete("page");
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/** Pecah daftar menjadi halaman; nomor halaman selalu valid. */
export function paginate<T>(items: T[], page: number, perPage: number): { items: T[]; page: number; totalPages: number; total: number } {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(Math.max(1, Math.trunc(page) || 1), totalPages);
  const start = (safePage - 1) * perPage;
  return { items: items.slice(start, start + perPage), page: safePage, totalPages, total };
}
