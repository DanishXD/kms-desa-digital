import { beforeEach, describe, expect, it } from "vitest";
import {
  createClaim,
  createInnovation,
  getInnovation,
  getInnovator,
  getVillage,
  listAssessments,
  listClaims,
  listClaimsForUser,
  listInnovations,
  listInnovators,
  listVillages,
  mapDbInnovation,
  moderateClaim,
  registerUser,
  resetMemoryForTests,
  updateInnovation,
  verifyCredentials,
} from "./store";
import type { SessionUser } from "./store";

const admin: SessionUser = { id: "u_seed_0", email: "admin@digidesa.id", name: "Admin KMS", role: "ADMIN" };
const ahmad: SessionUser = { id: "u_seed_1", email: "inovator@tani.id", name: "Ahmad Hidayat", role: "INNOVATOR", innovatorId: "n_seed_0" };
const petir: SessionUser = { id: "u_seed_4", email: "desa@petir.id", name: "Perangkat Desa Petir", role: "VILLAGE", villageId: "v_seed_0" };
const sembalun: SessionUser = { id: "u_seed_5", email: "desa@sembalun.id", name: "Perangkat Desa Sembalun", role: "VILLAGE", villageId: "v_seed_1" };

beforeEach(() => resetMemoryForTests());

describe("updateInnovation", () => {
  it("menolak edit konten oleh INNOVATOR saat inovasi sudah PUBLISHED", async () => {
    await expect(updateInnovation(ahmad, "i_seed_0", { title: "Judul diubah diam-diam" })).rejects.toThrow(/hanya dapat diubah/i);
  });

  it("mengizinkan edit konten oleh INNOVATOR saat inovasi masih DRAFT", async () => {
    await updateInnovation(ahmad, "i_seed_13", { title: "Bank Sampah Poin Baru" });
    const item = await getInnovation("i_seed_13");
    expect(item?.title).toBe("Bank Sampah Poin Baru");
  });

  it("mengizinkan ADMIN mengedit inovasi berstatus apa pun", async () => {
    await updateInnovation(admin, "i_seed_0", { impact: "Dampak diperbarui admin." });
    const item = await getInnovation("i_seed_0");
    expect(item?.impact).toBe("Dampak diperbarui admin.");
  });

  it("mempertahankan solution/impact saat draf diajukan (HIGH-04)", async () => {
    await updateInnovation(ahmad, "i_seed_13", { solution: "Solusi baru dari inovator.", impact: "Dampak baru dari inovator." }, "SUBMITTED");
    const item = await getInnovation("i_seed_13");
    expect(item?.status).toBe("SUBMITTED");
    expect(item?.solution).toBe("Solusi baru dari inovator.");
    expect(item?.impact).toBe("Dampak baru dari inovator.");
  });

  it("menolak kategori yang tidak ada", async () => {
    await expect(updateInnovation(admin, "i_seed_0", { categoryId: "c_tidak_ada" })).rejects.toThrow("Kategori tidak ditemukan.");
  });
});

describe("createInnovation", () => {
  it("menolak kategori yang tidak ada", async () => {
    await expect(createInnovation(ahmad, {
      title: "Inovasi Uji Kategori",
      shortDescription: "Deskripsi singkat untuk pengujian kategori.",
      description: "Deskripsi lengkap yang cukup panjang untuk lolos validasi minimum.",
      categoryId: "c_tidak_ada",
    })).rejects.toThrow("Kategori tidak ditemukan.");
  });
});

describe("createClaim", () => {
  it("menolak inovasi yang belum PUBLISHED", async () => {
    await expect(createClaim(sembalun, "i_seed_10", "Kami ingin mencoba inovasi ini di desa kami.")).rejects.toThrow("belum tersedia");
  });

  it("menolak klaim ulang bila desa sudah APPROVED", async () => {
    await expect(createClaim(petir, "i_seed_0", "Kami ingin menambah unit irigasi tahun ini.")).rejects.toThrow("sudah mengadopsi");
  });

  it("menolak innovationId yang tidak ada", async () => {
    await expect(createClaim(petir, "i_tidak_ada", "Kami ingin mencoba inovasi ini di desa kami.")).rejects.toThrow("tidak ditemukan");
  });

  it("menerima klaim pertama dan menolak klaim aktif kedua", async () => {
    const id = await createClaim(sembalun, "i_seed_0", "Kami ingin memasang irigasi di sawah kelompok tani.");
    expect(id).toMatch(/^cl_/);
    await expect(createClaim(sembalun, "i_seed_0", "Pengajuan kedua saat yang pertama masih aktif.")).rejects.toThrow("masih aktif");
  });
});

describe("listClaimsForUser", () => {
  it("mengembalikan nol baris untuk VILLAGE tanpa villageId", async () => {
    const items = await listClaimsForUser({ id: "u_x", email: "x@x.id", name: "X", role: "VILLAGE" });
    expect(items).toEqual([]);
  });

  it("mengembalikan nol baris untuk INNOVATOR tanpa innovatorId", async () => {
    const items = await listClaimsForUser({ id: "u_x", email: "x@x.id", name: "X", role: "INNOVATOR" });
    expect(items).toEqual([]);
  });

  it("membatasi VILLAGE ke klaim desanya sendiri", async () => {
    const items = await listClaimsForUser(petir);
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((c) => c.villageId === "v_seed_0")).toBe(true);
  });

  it("menyembunyikan catatan moderator dari INNOVATOR", async () => {
    const items = await listClaimsForUser(ahmad);
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((c) => c.notes === undefined)).toBe(true);
  });

  it("mempertahankan catatan moderator untuk ADMIN", async () => {
    const items = await listClaimsForUser(admin);
    expect(items.some((c) => typeof c.notes === "string" && c.notes.length > 0)).toBe(true);
  });
});

describe("fail-closed di level store", () => {
  it("listInnovations dengan mine kosong atau undefined melempar, bukan mengembalikan semua", async () => {
    await expect(listInnovations({ mine: "" })).rejects.toThrow(/mine/i);
    await expect(listInnovations({ mine: undefined })).rejects.toThrow(/mine/i);
  });

  it("listAssessments tanpa villageId mengembalikan nol", async () => {
    expect(await listAssessments("")).toEqual([]);
  });

  it("listClaims dengan filter kosong mengembalikan nol, bukan semua", async () => {
    expect(await listClaims({ villageId: "" })).toEqual([]);
    expect(await listClaims({ status: "" })).toEqual([]);
    expect(await listClaims({ innovatorId: "" })).toEqual([]);
    expect((await listClaims({})).length).toBeGreaterThan(0);
  });
});

describe("DTO publik", () => {
  const privateKeys = ["userId", "phone", "latitude", "longitude", "passwordHash"];

  it("listVillages tidak membocorkan pemilik akun atau koordinat", async () => {
    const items = await listVillages();
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      for (const key of privateKeys) expect(item).not.toHaveProperty(key);
    }
  });

  it("getVillage tidak membocorkan pemilik akun atau koordinat dan menghitung klaim", async () => {
    const item = await getVillage("v_seed_0");
    expect(item).not.toBeNull();
    for (const key of privateKeys) expect(item).not.toHaveProperty(key);
    expect(item?.claimCount).toBe(item?.claims.length);
  });

  it("listInnovators dan getInnovator tidak membocorkan userId/phone", async () => {
    const items = await listInnovators();
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      for (const key of privateKeys) expect(item).not.toHaveProperty(key);
    }
    const one = await getInnovator("n_seed_0");
    expect(one).not.toBeNull();
    for (const key of privateKeys) expect(one).not.toHaveProperty(key);
  });
});

describe("registerUser", () => {
  it("menolak email duplikat tanpa memandang huruf besar/kecil", async () => {
    await expect(registerUser("Admin Lain", "  ADMIN@DIGIDESA.ID ", "rahasia123", "VILLAGE")).rejects.toThrow("Email sudah terdaftar.");
  });

  it("menyimpan email dalam bentuk ternormalisasi", async () => {
    const user = await registerUser("Warga Baru", "  Warga.Baru@Desa.ID ", "rahasia123", "VILLAGE");
    expect(user.email).toBe("warga.baru@desa.id");
    await expect(registerUser("Warga Baru", "warga.baru@desa.id", "rahasia123", "VILLAGE")).rejects.toThrow("Email sudah terdaftar.");
  });
});

describe("adopsi (APPROVED, distinct desa)", () => {
  it("klaim PENDING tidak menambah angka adopsi inovasi", async () => {
    const before = (await getInnovation("i_seed_0"))!.claimCount;
    await createClaim(sembalun, "i_seed_0", "Kami ingin memasang irigasi di sawah kelompok tani.");
    expect((await getInnovation("i_seed_0"))!.claimCount).toBe(before);
  });

  it("angka adopsi naik setelah klaim disetujui", async () => {
    const before = (await getInnovation("i_seed_0"))!.claimCount;
    const id = await createClaim(sembalun, "i_seed_0", "Kami ingin memasang irigasi di sawah kelompok tani.");
    await moderateClaim(admin, id, "REVIEWING");
    await moderateClaim(admin, id, "APPROVED");
    expect((await getInnovation("i_seed_0"))!.claimCount).toBe(before + 1);
  });

  it("angka adopsi desa menghitung inovasi unik yang APPROVED", async () => {
    const petirBefore = (await getVillage("v_seed_0"))!.claimCount;
    expect(petirBefore).toBeGreaterThan(0);
    const pending = (await getVillage("v_seed_0"))!.claims.filter((c) => c.status !== "APPROVED").length;
    expect(petirBefore).toBe((await getVillage("v_seed_0"))!.claims.length - pending);
    const list = await listVillages();
    expect(list.find((v) => v.id === "v_seed_0")?.claimCount).toBe(petirBefore);
  });
});

describe("listInnovations", () => {
  it("mencari juga lewat nama inovator dan kategori seperti backend DB", async () => {
    const byInnovator = await listInnovations({ q: "Ahmad Hidayat", publishedOnly: true });
    expect(byInnovator.items.length).toBeGreaterThan(0);
    const byCategory = await listInnovations({ q: "Smart Farming", publishedOnly: true });
    expect(byCategory.items.length).toBeGreaterThan(0);
  });

  it("mengabaikan nomor halaman yang tidak valid", async () => {
    const page = await listInnovations({ page: Number("abc"), publishedOnly: true });
    expect(page.page).toBe(1);
    const zero = await listInnovations({ page: 0, publishedOnly: true });
    expect(zero.page).toBe(1);
  });

  it("urutan stabil dengan tie-breaker id saat tanggal sama", async () => {
    const a = await listInnovations({ sort: "title", publishedOnly: true, perPage: 200 });
    const b = await listInnovations({ sort: "title", publishedOnly: true, perPage: 200 });
    expect(a.items.map((i) => i.id)).toEqual(b.items.map((i) => i.id));
  });
});

describe("verifyCredentials", () => {
  it("menerima kredensial benar dan menolak yang salah", async () => {
    expect(await verifyCredentials("desa@petir.id", "desa123")).toMatchObject({ role: "VILLAGE" });
    expect(await verifyCredentials("desa@petir.id", "salah")).toBeNull();
    expect(await verifyCredentials("tidak-ada@desa.id", "apa-saja")).toBeNull();
  });
});

describe("mapDbInnovation", () => {
  it("memakai label netral saat relasi kategori/inovator yatim", () => {
    const mapped = mapDbInnovation({
      id: "i_1",
      title: "Inovasi Yatim",
      slug: "inovasi-yatim",
      shortDescription: "Data relasi hilang.",
      description: "Data relasi hilang tetapi halaman harus tetap tampil.",
      categoryId: "c_hilang",
      category: null,
      problem: null, solution: null, benefits: null, implementation: null,
      technology: null, requirements: null, estimatedCost: null, impact: null,
      status: "PUBLISHED",
      innovatorId: "n_hilang",
      innovator: null,
      createdAt: new Date("2026-01-01T00:00:00Z"),
      updatedAt: new Date("2026-01-01T00:00:00Z"),
      publishedAt: null,
      _count: { claims: 2 },
    });
    expect(mapped.categoryName).toBe("Tanpa kategori");
    expect(mapped.innovatorName).toBe("Tanpa inovator");
    expect(mapped.claimCount).toBe(2);
  });
});
