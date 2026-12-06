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

/**
 * Label error yang aman untuk log: kode Prisma atau nama kelas error saja.
 * Pesan error bisa memuat email/query, jadi jangan pernah dicetak mentah.
 */
export function errorLabel(error: unknown): string {
  if (error && typeof error === "object") {
    const code = (error as { code?: unknown }).code;
    if (typeof code === "string" && code) return code;
  }
  return error instanceof Error ? error.name : "UnknownError";
}

export function logError(scope: string, error: unknown): void {
  console.error(`[${scope}] ${errorLabel(error)}`);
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
  // Jangan kirim stack/query ke klien; log hanya kode/nama error.
  logError("api", error);
  return { message: "Terjadi kesalahan. Coba lagi.", status: 500 };
}
