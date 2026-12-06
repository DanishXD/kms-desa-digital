import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "./security-headers";

describe("securityHeaders", () => {
  it("memasang CSP, nosniff, dan larangan framing", () => {
    const byKey = new Map(securityHeaders(false).map((h) => [h.key, h.value]));
    expect(byKey.get("X-Content-Type-Options")).toBe("nosniff");
    expect(byKey.get("X-Frame-Options")).toBe("DENY");
    expect(byKey.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(byKey.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
  });

  it("tidak mengizinkan eval di produksi", () => {
    expect(contentSecurityPolicy(false)).not.toContain("unsafe-eval");
    expect(contentSecurityPolicy(false)).toContain("upgrade-insecure-requests");
    expect(contentSecurityPolicy(false)).not.toContain("ws:");
  });

  it("mengizinkan eval dan websocket saat development", () => {
    const csp = contentSecurityPolicy(true);
    expect(csp).toContain("unsafe-eval");
    expect(csp).toContain("ws:");
    expect(csp).not.toContain("upgrade-insecure-requests");
  });
});
