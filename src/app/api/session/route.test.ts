import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));

import { GET } from "./route";

beforeEach(() => authMock.mockReset());

describe("GET /api/session", () => {
  it("mengembalikan status anonim tanpa sesi", async () => {
    authMock.mockResolvedValue(null);
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ authenticated: false, name: null, role: null });
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("hanya mengirim name/role, bukan id atau data sensitif", async () => {
    authMock.mockResolvedValue({ user: { id: "u_seed_0", email: "admin@digidesa.id", name: "Admin KMS", role: "ADMIN" } });
    const res = await GET();
    const body = await res.json();
    expect(body).toEqual({ authenticated: true, name: "Admin KMS", role: "ADMIN" });
    expect(body).not.toHaveProperty("id");
    expect(body).not.toHaveProperty("email");
  });
});
