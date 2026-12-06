import { describe, expect, it } from "vitest";
import { createClaim, moderateClaim } from "./store";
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
