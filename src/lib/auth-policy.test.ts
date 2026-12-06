import { describe, expect, it } from "vitest";
import { isAllowedAuthProvider, ROLE_REFRESH_MS, safeCallback, shouldRefreshSessionUser } from "./auth-policy";

describe("isAllowedAuthProvider", () => {
  it("hanya mengizinkan credentials", () => {
    expect(isAllowedAuthProvider("credentials")).toBe(true);
    expect(isAllowedAuthProvider("google")).toBe(false);
    expect(isAllowedAuthProvider(undefined)).toBe(false);
  });
});

describe("shouldRefreshSessionUser", () => {
  it("menyegarkan bila cap waktu belum ada", () => {
    expect(shouldRefreshSessionUser(undefined)).toBe(true);
    expect(shouldRefreshSessionUser("bukan angka")).toBe(true);
  });

  it("menyegarkan setelah 5 menit", () => {
    const now = 10_000_000;
    expect(shouldRefreshSessionUser(now - ROLE_REFRESH_MS + 1, now)).toBe(false);
    expect(shouldRefreshSessionUser(now - ROLE_REFRESH_MS, now)).toBe(true);
  });
});

describe("safeCallback", () => {
  it("menerima path internal", () => {
    expect(safeCallback("/dashboard")).toBe("/dashboard");
    expect(safeCallback("/innovations/abc?x=1")).toBe("/innovations/abc?x=1");
  });

  it("menolak URL eksternal dan trik backslash", () => {
    expect(safeCallback("https://evil.example")).toBe("/dashboard");
    expect(safeCallback("//evil.example")).toBe("/dashboard");
    expect(safeCallback("/\\evil.example")).toBe("/dashboard");
    expect(safeCallback(null)).toBe("/dashboard");
  });
});
