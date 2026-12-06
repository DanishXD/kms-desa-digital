import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));

import { PATCH, POST, GET } from "./route";
import { getInnovation, resetMemoryForTests } from "@/server/store";

const admin = { user: { id: "u_seed_0", email: "admin@digidesa.id", name: "Admin KMS", role: "ADMIN" } };

const jsonRequest = (method: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://kms.example/api/innovations", { method, headers: { "content-type": "application/json", host: "kms.example", ...headers }, body: JSON.stringify(body) });

beforeEach(() => {
  resetMemoryForTests();
  authMock.mockReset();
});

describe("PATCH /api/innovations", () => {
  it("menolak request tanpa sesi", async () => {
    authMock.mockResolvedValue(null);
    const res = await PATCH(jsonRequest("PATCH", { id: "i_seed_10", status: "APPROVED" }));
    expect(res.status).toBe(401);
  });

  it("menolak Origin lintas situs", async () => {
    authMock.mockResolvedValue(admin);
    const res = await PATCH(jsonRequest("PATCH", { id: "i_seed_10", status: "APPROVED" }, { origin: "https://evil.example" }));
    expect(res.status).toBe(403);
  });

  it("menolak status di luar enum", async () => {
    authMock.mockResolvedValue(admin);
    const res = await PATCH(jsonRequest("PATCH", { id: "i_seed_10", status: "HACKED" }));
    expect(res.status).toBe(400);
  });

  it("admin dapat memindahkan inovasi UNDER_REVIEW ke APPROVED", async () => {
    authMock.mockResolvedValue(admin);
    const res = await PATCH(jsonRequest("PATCH", { id: "i_seed_10", status: "APPROVED" }));
    expect(res.status).toBe(200);
    expect((await getInnovation("i_seed_10"))?.status).toBe("APPROVED");
  });

  it("menolak patch konten tanpa kategori yang valid", async () => {
    authMock.mockResolvedValue(admin);
    const res = await PATCH(jsonRequest("PATCH", { id: "i_seed_0", categoryId: "c_tidak_ada" }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Kategori tidak ditemukan.");
  });

  it("mempertahankan solution/impact saat draf diajukan lewat route (HIGH-04)", async () => {
    authMock.mockResolvedValue({ user: { id: "u_seed_1", email: "inovator@tani.id", name: "Ahmad Hidayat", role: "INNOVATOR", innovatorId: "n_seed_0" } });
    const res = await PATCH(jsonRequest("PATCH", {
      id: "i_seed_13",
      solution: "Solusi lewat route.",
      impact: "Dampak lewat route.",
      status: "SUBMITTED",
    }));
    expect(res.status).toBe(200);
    const item = await getInnovation("i_seed_13");
    expect(item?.status).toBe("SUBMITTED");
    expect(item?.solution).toBe("Solusi lewat route.");
    expect(item?.impact).toBe("Dampak lewat route.");
  });
});

describe("POST /api/innovations", () => {
  it("menolak non-innovator", async () => {
    authMock.mockResolvedValue(admin);
    const res = await POST(jsonRequest("POST", { title: "Inovasi Uji", shortDescription: "Deskripsi singkat uji.", description: "Deskripsi lengkap yang cukup panjang untuk validasi.", categoryId: "c_tidak_ada" }));
    expect(res.status).toBe(403);
    expect((await res.json()).error).toMatch(/INNOVATOR/);
  });
});

describe("GET /api/innovations", () => {
  it("mengabaikan nilai status yang tidak dikenal", async () => {
    authMock.mockResolvedValue(admin);
    const all = await (await GET(new Request("https://kms.example/api/innovations?all=1"))).json();
    const invalid = await (await GET(new Request("https://kms.example/api/innovations?all=1&status=HACKED"))).json();
    expect(invalid.items.length).toBe(all.items.length);
  });
});
