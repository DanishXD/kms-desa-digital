import { describe, expect, it } from "vitest";
import { isAllowedAuthProvider, ROLE_REFRESH_MS, shouldRefreshSessionUser } from "./auth-policy";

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
