/**
 * Header keamanan response. Ditaruh di modul terpisah supaya bisa diuji tanpa
 * memuat next.config. Aplikasi tidak memakai middleware/proxy (keputusan
 * arsitektur), jadi header dipasang lewat konfigurasi `headers()` Next.
 */
export type SecurityHeader = { key: string; value: string };

export function contentSecurityPolicy(dev: boolean): string {
  return [
    "default-src 'self'",
    // Next menyisipkan script hidrasi inline; tanpa nonce (tidak ada proxy)
    // 'unsafe-inline' diperlukan agar aplikasi tetap berjalan.
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self'${dev ? " ws: wss:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export function securityHeaders(dev = process.env.NODE_ENV === "development"): SecurityHeader[] {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(dev) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ];
}
