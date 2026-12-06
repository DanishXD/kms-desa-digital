/**
 * AppError = kesalahan bisnis yang pesannya aman ditampilkan ke klien.
 * Semua error lain dianggap internal dan tidak boleh membocorkan detail.
 */
export class AppError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "AppError";
    this.status = status;
  }
}

export interface PublicError {
  message: string;
  status: number;
}

/** Kode error Prisma yang dikenal (mis. P2002 = unique constraint). */
export function isPrismaError(error: unknown, code: string): boolean {
  return !!error && typeof error === "object" && (error as { code?: unknown }).code === code;
}

/**
 * Prisma Mongo melempar error ini bila relasi wajib yang di-`include` ternyata
 * tidak ada (data yatim). Pemanggil harus memperlakukan hasilnya sebagai kosong,
 * bukan menjatuhkan seluruh halaman.
 */
export function isInconsistentQueryResult(error: unknown): boolean {
  return error instanceof Error && /Inconsistent query result/i.test(error.message);
}

/** Ubah error apa pun menjadi respons publik yang aman. */
export function publicError(error: unknown): PublicError {
  if (error instanceof AppError) return { message: error.message, status: error.status };
  // Jangan kirim stack/query ke klien; catat di log server tanpa data sensitif.
  console.error("[api] unhandled error:", error instanceof Error ? error.message : error);
  return { message: "Terjadi kesalahan. Coba lagi.", status: 500 };
}
