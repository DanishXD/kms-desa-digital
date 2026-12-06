// Batas akses data lintas fitur — fungsi murni agar mudah diuji tanpa I/O.
// `Viewer` sengaja struktural supaya tidak bergantung pada tipe server.
export interface Viewer {
  role: string;
  villageId?: string;
  innovatorId?: string;
}

export interface ClaimScope {
  all: boolean;
  villageId?: string;
  innovatorId?: string;
}

/** Scope klaim berdasarkan peran. Peran tak dikenal tidak mendapat scope apa pun (nol baris). */
export function claimFilterFor(user: Viewer): ClaimScope {
  if (user.role === "ADMIN") return { all: true };
  // Scope tanpa id tetap fail-closed: jangan pernah menjadi "semua baris".
  if (user.role === "VILLAGE") return user.villageId ? { all: false, villageId: user.villageId } : { all: false };
  if (user.role === "INNOVATOR") return user.innovatorId ? { all: false, innovatorId: user.innovatorId } : { all: false };
  return { all: false };
}

/** Peran yang dikenali aplikasi; peran lain tidak boleh masuk dashboard. */
export const KNOWN_ROLES = ["ADMIN", "INNOVATOR", "VILLAGE", "KEMENTERIAN"] as const;
export type KnownRole = (typeof KNOWN_ROLES)[number];
export function isKnownRole(role: unknown): role is KnownRole {
  return typeof role === "string" && (KNOWN_ROLES as readonly string[]).includes(role);
}

/** Hanya ADMIN yang boleh melihat seluruh katalog, termasuk draf. */
export function canListAllInnovations(role: string | undefined): boolean {
  return role === "ADMIN";
}
