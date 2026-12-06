import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));

import { PATCH, POST, GET } from "./route";
import { resetMemoryForTests } from "@/server/store";

const village = { user: { id: "u_seed_5", email: "desa@sembalun.id", name: "Perangkat Desa Sembalun", role: "VILLAGE", villageId: "v_seed_1" } };
const admin = { user: { id: "u_seed_0", email: "admin@digidesa.id", name: "Admin KMS", role: "ADMIN" } };

const jsonRequest = (url: string, method: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(url, { method, headers: { "content-type": "application/json", host: "kms.example", ...headers }, body: JSON.stringify(body) });

beforeEach(() => {
  resetMemoryForTests();
  authMock.mockReset();
});

describe("POST /api/claims", () => {
  it("menolak request tanpa sesi", async () => {
    authMock.mockResolvedValue(null);
    const res = await POST(jsonRequest("https://kms.example/api/claims", "POST", { innovationId: "i_seed_0", message: "Kami ingin mencoba irigasi di sawah desa." }));
    expect(res.status).toBe(401);
  });

  it("menolak Origin lintas situs", async () => {
    authMock.mockResolvedValue(village);
    const res = await POST(jsonRequest("https://kms.example/api/claims", "POST", { innovationId: "i_seed_0", message: "Kami ingin mencoba irigasi di sawah desa." }, { origin: "https://evil.example" }));
    expect(res.status).toBe(403);
  });

  it("menerima klaim valid dari akun desa", async () => {
    authMock.mockResolvedValue(village);
    const res = await POST(jsonRequest("https://kms.example/api/claims", "POST", { innovationId: "i_seed_0", message: "Kami ingin mencoba irigasi di sawah desa." }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true });
  });

  it("menolak body yang tidak valid", async () => {
    authMock.mockResolvedValue(village);
    const res = await POST(jsonRequest("https://kms.example/api/claims", "POST", { innovationId: "i_seed_0", message: "pendek" }));
    expect(res.status).toBe(400);
  });

  it("menolak IDOR: desa lain tidak bisa membatalkan klaim desa pemilik", async () => {
    authMock.mockResolvedValue(village);
    const created = await POST(jsonRequest("https://kms.example/api/claims", "POST", { innovationId: "i_seed_0", message: "Kami ingin mencoba irigasi di sawah desa." }));
    const { id } = await created.json();
    // Desa Petir (v_seed_0) mencoba membatalkan klaim milik Desa Sembalun (v_seed_1).
    authMock.mockResolvedValue({ user: { id: "u_seed_4", email: "desa@petir.id", name: "Perangkat Desa Petir", role: "VILLAGE", villageId: "v_seed_0" } });
    const res = await PATCH(jsonRequest("https://kms.example/api/claims", "PATCH", { id, action: "CANCELLED" }));
    expect(res.status).toBe(403);
  });
});

describe("PATCH /api/claims", () => {
  it("menolak aksi di luar enum", async () => {
    authMock.mockResolvedValue({ user: { id: "u_seed_0", role: "ADMIN" } });
    const res = await PATCH(jsonRequest("https://kms.example/api/claims", "PATCH", { id: "cl_x", action: "HACKED" }));
    expect(res.status).toBe(400);
  });

  it("mengembalikan 403 saat non-admin memoderasi", async () => {
    authMock.mockResolvedValue(village);
    const res = await PATCH(jsonRequest("https://kms.example/api/claims", "PATCH", { id: "cl_tidak_ada", action: "APPROVED" }));
    expect(res.status).toBe(403);
  });
});

describe("GET /api/claims", () => {
  it("mengabaikan nilai status yang tidak dikenal", async () => {
    authMock.mockResolvedValue(admin);
    const all = await (await GET(new Request("https://kms.example/api/claims"))).json();
    const invalid = await (await GET(new Request("https://kms.example/api/claims?status=HACKED"))).json();
    expect(invalid.items.length).toBe(all.items.length);
  });
});
