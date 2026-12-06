/**
 * Seed menghapus seluruh koleksi (deleteMany) sebelum mengisi ulang. Satu
 * salah ketik perintah di mesin yang menunjuk database produksi bisa
 * menghapus data nyata, jadi seed hanya boleh jalan bila operator secara
 * eksplisit menulis SEED_CONFIRM=yes.
 */
export function seedAllowed(env: Record<string, string | undefined> = process.env): boolean {
  return env.SEED_CONFIRM === "yes";
}

export const SEED_BLOCKED_MESSAGE =
  "Seed membuang seluruh data di DATABASE_URL. Jalankan ulang dengan SEED_CONFIRM=yes bila memang menargetkan database yang boleh di-reset.";
