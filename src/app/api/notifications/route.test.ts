import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));

import { GET, PATCH } from "./route";
import { resetMemoryForTests } from "@/server/store";

const petir = { user: { id: "u_seed_4", email: "desa@petir.id", name: "Perangkat Desa Petir", role: "VILLAGE", villageId: "v_seed_0" } };

beforeEach(() => {
  resetMemoryForTests();
  authMock.mockReset();
});

describe("/api/notifications", () => {
  it("menolak tanpa sesi", async () => {
    authMock.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
    expect((await PATCH(new Request("https://kms.example/api/notifications", { method: "PATCH", headers: { host: "kms.example" } }))).status).toBe(401);
  });

  it("mengembalikan daftar dan unread untuk user login", async () => {
    authMock.mockResolvedValue(petir);
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.items)).toBe(true);
    expect(typeof body.unread).toBe("number");
  });

  it("menandai semua notifikasi terbaca", async () => {
    authMock.mockResolvedValue(petir);
    const res = await PATCH(new Request("https://kms.example/api/notifications", { method: "PATCH", headers: { host: "kms.example" } }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const after = await (await GET()).json();
    expect(after.unread).toBe(0);
  });

  it("menolak PATCH dari Origin lintas situs", async () => {
    authMock.mockResolvedValue(petir);
    const res = await PATCH(new Request("https://kms.example/api/notifications", { method: "PATCH", headers: { host: "kms.example", origin: "https://evil.example" } }));
    expect(res.status).toBe(403);
  });
});
