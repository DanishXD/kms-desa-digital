import { describe, expect, it } from "vitest";
import { createClaim, listClaims, listInnovations, moderateClaim } from "./store";
import type { SessionUser } from "./store";

const admin: SessionUser = { id: "u_seed_0", email: "admin@digidesa.id", name: "Admin KMS", role: "ADMIN" };
const petir: SessionUser = { id: "u_seed_4", email: "desa@petir.id", name: "Perangkat Desa Petir", role: "VILLAGE", villageId: "v_seed_0" };

/**
 * Jalankan fungsi repository pada backend Prisma palsu. Ini menguji perilaku
 * kode DB (optimistic lock & create-lalu-cek) tanpa menyentuh Atlas.
 */
async function withFakePrisma<T>(fake: unknown, run: () => Promise<T>): Promise<T> {
  const g = globalThis as unknown as { __prisma?: unknown };
  const previousClient = g.__prisma;
  const previousUrl = process.env.DATABASE_URL;
  process.env.DATABASE_URL = "mongodb://fake-for-test";
  g.__prisma = fake;
  try {
    return await run();
  } finally {
    g.__prisma = previousClient;
    if (previousUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousUrl;
  }
}

describe("moderateClaim (backend Prisma)", () => {
  it("menolak bila status berubah di antara baca dan tulis", async () => {
    const calls: unknown[] = [];
    const fake = {
      claim: {
        findUnique: async () => ({ id: "cl_1", status: "PENDING", village: { userId: "u_seed_4" }, innovation: { title: "IrigasiKu" } }),
        updateMany: async (args: unknown) => {
          calls.push(args);
          return { count: 0 };
        },
      },
      auditLog: { create: async () => ({}) },
      notification: { create: async () => ({}) },
    };
    await withFakePrisma(fake, async () => {
      await expect(moderateClaim(admin, "cl_1", "REVIEWING")).rejects.toThrow("sudah berubah");
    });
    expect(calls[0]).toMatchObject({ where: { id: "cl_1", status: "PENDING" } });
  });
});

describe("createClaim (backend Prisma)", () => {
  it("menghapus create yang kalah balapan dan menolak klaim kedua", async () => {
    const deleted: string[] = [];
    const fake = {
      innovation: { findUnique: async () => ({ id: "507f1f77bcf86cd799439011", status: "PUBLISHED", title: "IrigasiKu" }) },
      claim: {
        findFirst: async () => null,
        create: async () => ({ id: "cl_baru" }),
        findMany: async () => [{ id: "cl_lama" }, { id: "cl_baru" }],
        delete: async ({ where }: { where: { id: string } }) => {
          deleted.push(where.id);
          return {};
        },
      },
      village: { findUnique: async () => ({ name: "Desa Petir" }) },
      user: { findMany: async () => [] },
      auditLog: { create: async () => ({}) },
      notification: { create: async () => ({}) },
    };
    await withFakePrisma(fake, async () => {
      await expect(createClaim(petir, "507f1f77bcf86cd799439011", "Kami ingin memasang irigasi di sawah kelompok.")).rejects.toThrow("masih aktif");
    });
    expect(deleted).toEqual(["cl_baru"]);
  });
});

describe("relasi yatim (Inconsistent query result)", () => {
  const inconsistent = () => new Error("Inconsistent query result: Field innovator is required to return data, got 'null' instead.");

  it("listInnovations mengulang tanpa include dan mengisi label lewat lookup terpisah", async () => {
    let calls = 0;
    const fake = {
      innovation: {
        count: async () => 1,
        findMany: async (args: { include?: unknown }) => {
          calls++;
          if (args.include) throw inconsistent();
          return [{
            id: "507f1f77bcf86cd799439011", title: "Inovasi Yatim", slug: "inovasi-yatim",
            shortDescription: "Ringkas", description: "Deskripsi panjang.",
            categoryId: "507f1f77bcf86cd799439012", innovatorId: "507f1f77bcf86cd799439013",
            problem: null, solution: null, benefits: null, implementation: null,
            technology: null, requirements: null, estimatedCost: null, impact: null,
            status: "PUBLISHED", createdAt: new Date("2026-01-01"), updatedAt: new Date("2026-01-01"), publishedAt: null,
          }];
        },
      },
      category: { findMany: async () => [{ id: "507f1f77bcf86cd799439012", name: "Kategori Uji", slug: "kategori-uji" }] },
      innovator: { findMany: async () => [{ id: "507f1f77bcf86cd799439013", name: "Inovator Uji", organization: "Org" }] },
      claim: { findMany: async () => [{ innovationId: "507f1f77bcf86cd799439011", villageId: "507f1f77bcf86cd799439015" }] },
    };
    const result = await withFakePrisma(fake, () => listInnovations({ publishedOnly: true }));
    expect(calls).toBe(2);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].categoryName).toBe("Kategori Uji");
    expect(result.items[0].innovatorName).toBe("Inovator Uji");
  });

  it("listClaims mengulang tanpa include dan mengisi judul lewat lookup terpisah", async () => {
    let calls = 0;
    const fake = {
      claim: {
        findMany: async (args: { include?: unknown }) => {
          calls++;
          if (args.include) throw inconsistent();
          return [{ id: "cl_1", innovationId: "507f1f77bcf86cd799439014", villageId: "507f1f77bcf86cd799439015", status: "PENDING", message: "Butuh irigasi", notes: null, submittedAt: new Date("2026-01-01"), reviewedAt: null }];
        },
      },
      innovation: { findMany: async () => [{ id: "507f1f77bcf86cd799439014", title: "Inovasi Uji" }] },
      village: { findMany: async () => [{ id: "507f1f77bcf86cd799439015", name: "Desa Uji" }] },
    };
    const items = await withFakePrisma(fake, () => listClaims({}));
    expect(calls).toBe(2);
    expect(items).toHaveLength(1);
    expect(items[0].innovationTitle).toBe("Inovasi Uji");
    expect(items[0].villageName).toBe("Desa Uji");
  });
});
