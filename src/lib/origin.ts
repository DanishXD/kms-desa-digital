/**
 * Pemeriksaan Origin untuk permintaan yang mengubah data (POST/PATCH/DELETE).
 * Cookie sesi sudah SameSite, tetapi cek Origin menutup celah CSRF dari
 * browser lama atau request lintas situs yang tetap membawa cookie.
 *
 * Aturan: request tanpa Origin (curl, server-to-server, form lama) tetap
 * diterima agar tidak memutus integrasi; bila Origin ada, host-nya harus sama
 * dengan Host request.
 */
export function isSameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  if (!origin) return true;
  const host = headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    // Origin "null" (iframe sandbox) atau nilai rusak tidak boleh lolos.
    return false;
  }
}

/** Respons 403 standar untuk mutasi lintas situs. */
export const CROSS_ORIGIN_MESSAGE = "Permintaan lintas situs ditolak.";
