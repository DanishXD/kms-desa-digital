import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));

import { GET } from "./route";
import { resetMemoryForTests } from "@/server/store";

const admin = { user: { id: "u_seed_0", email: "admin@digidesa.id", name: "Admin KMS", role: "ADMIN" } };
const village = { user: { id: "u_seed_4", email: "desa@petir.id", name: "Perangkat Desa Petir", role: "VILLAGE", villageId: "v_seed_0" } };

beforeEach(() => {
  resetMemoryForTests();
  authMock.mockReset();
});

describe("GET /api/admin/analytics", () => {
  it("menolak non-admin", async () => {
    authMock.mockResolvedValue(village);
    expect((await GET()).status).toBe(403);
  });

  it("menolak tanpa sesi", async () => {
    authMock.mockResolvedValue(null);
    expect((await GET()).status).toBe(403);
  });

  it("mengembalikan stats, charts, dan activity untuk ADMIN", async () => {
    authMock.mockResolvedValue(admin);
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.stats).toBeTruthy();
    expect(body.charts).toBeTruthy();
    expect(Array.isArray(body.activity)).toBe(true);
  });
});
