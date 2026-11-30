import { describe, expect, it } from "vitest";
import { CATEGORIES, CLAIMS, INNOVATIONS, INNOVATORS, USERS, VILLAGES } from "./seed-data";

describe("dataset seed KMS", () => {
  const unique = <T,>(items: readonly T[], key: (item: T) => string) => new Set(items.map(key)).size;

  it("menghasilkan kunci unik untuk email, nama, dan slug", () => {
    expect(unique(USERS, (u) => u.email)).toBe(USERS.length);
    expect(unique(INNOVATORS, (n) => n.name)).toBe(INNOVATORS.length);
    expect(unique(VILLAGES, (v) => v.name)).toBe(VILLAGES.length);
    expect(unique(INNOVATIONS, (i) => i.slug)).toBe(INNOVATIONS.length);
    expect(unique(CATEGORIES, (c) => c.slug)).toBe(CATEGORIES.length);
  });

  it("setiap inovasi memiliki inovator dan kategori yang terdaftar", () => {
    const innovators = new Set(INNOVATORS.map((n) => n.name));
    const categories = new Set<string>(CATEGORIES.map((c) => c.slug));
    INNOVATIONS.forEach((i) => {
      expect(innovators.has(i.innovatorName), i.title).toBe(true);
      expect(categories.has(i.categorySlug), i.title).toBe(true);
    });
  });

  it("setiap klaim menunjuk ke inovasi dan desa yang terdaftar", () => {
    const slugs = new Set(INNOVATIONS.map((i) => i.slug));
    const names = new Set(VILLAGES.map((v) => v.name));
    CLAIMS.forEach((c) => {
      expect(slugs.has(c.innovationSlug), c.innovationSlug).toBe(true);
      expect(names.has(c.villageName), c.villageName).toBe(true);
    });
  });

  it("setiap pengguna inovator dan desa memiliki profil", () => {
    const innovatorEmails = new Set(INNOVATORS.map((n) => n.userEmail));
    const villageEmails = new Set(VILLAGES.map((v) => v.userEmail).filter(Boolean));
    USERS.filter((u) => u.role === "INNOVATOR").forEach((u) => {
      expect(innovatorEmails.has(u.email), u.email).toBe(true);
    });
    USERS.filter((u) => u.role === "VILLAGE").forEach((u) => {
      expect(villageEmails.has(u.email), u.email).toBe(true);
    });
  });

  it("menyediakan ukuran korpus yang terdokumentasi", () => {
    expect(INNOVATIONS.length).toBe(75);
    expect(INNOVATIONS.filter((i) => i.status === "PUBLISHED").length).toBe(52);
    expect(VILLAGES.length).toBe(20);
    expect(INNOVATORS.length).toBe(18);
    expect(CLAIMS.length).toBe(65);
    expect(USERS.length).toBe(37);
  });
});
