import { describe, expect, it } from "vitest";
import { aggregateAnswer, type AggregateData } from "./aggregation";

const data: AggregateData = {
  innovations: [
    { title: "IrigasiKu", slug: "irigasiku", categoryName: "Smart Farming", status: "PUBLISHED", claimCount: 3 },
    { title: "Posyandu Antre", slug: "posyandu-antre", categoryName: "Social Service", status: "PUBLISHED", claimCount: 1 },
    { title: "Draf Rahasia", slug: "draf", categoryName: "Smart Farming", status: "DRAFT", claimCount: 0 },
  ],
  villages: [{ name: "Petir" }, { name: "Sembalun" }],
  innovators: [{ name: "A" }, { name: "B" }, { name: "C" }],
  claims: [
    { status: "APPROVED", villageName: "Petir", innovationTitle: "IrigasiKu" },
    { status: "PENDING", villageName: "Sembalun", innovationTitle: "Posyandu Antre" },
  ],
};

describe("aggregateAnswer", () => {
  it("menghitung total inovasi tayang tanpa menghitung draf", () => {
    const r = aggregateAnswer("berapa inovasi yang tayang?", data, "PUBLIC");
    expect(r?.status).toBe("found");
    expect(r?.reply).toContain("2 inovasi");
    expect(r?.retrieval.mode).toBe("deterministic-aggregate");
  });

  it("non-ADMIN tidak melihat jumlah entri belum tayang", () => {
    const pub = aggregateAnswer("berapa inovasi yang tayang?", data, "PUBLIC");
    expect(pub?.reply).not.toContain("termasuk yang belum tayang");
    expect(pub?.retrieval.byCollection?.innovations).toBe(2);
    const admin = aggregateAnswer("berapa inovasi yang tayang?", data, "ADMIN");
    expect(admin?.reply).toContain("termasuk yang belum tayang");
    expect(admin?.retrieval.byCollection?.innovations).toBe(3);
  });

  it("meranking kategori secara deterministik", () => {
    const r = aggregateAnswer("ranking kategori terbanyak", data, "KEMENTERIAN");
    expect(r?.reply).toContain("Smart Farming 1");
    expect(r?.reply).toContain("Social Service 1");
  });

  it("meranking adopsi dari jumlah klaim", () => {
    const r = aggregateAnswer("inovasi dengan adopsi terbanyak", data, "PUBLIC");
    expect(r?.reply).toContain("IrigasiKu (3)");
  });

  it("menolak agregat klaim untuk PUBLIC", () => {
    const pub = aggregateAnswer("jumlah pengajuan per status", data, "PUBLIC");
    expect(pub?.status).toBe("needs_permission");
    expect(pub?.abstained).toBe(true);
    expect(pub?.scopeNote).toContain("publik");
  });

  it("ADMIN mendapat agregat seluruh pengajuan", () => {
    const admin = aggregateAnswer("jumlah pengajuan per status", data, "ADMIN");
    expect(admin?.status).toBe("found");
    expect(admin?.reply).toContain("APPROVED 1");
    expect(admin?.scopeNote).toContain("seluruh pengajuan");
  });

  it("KEMENTERIAN hanya mendapat agregat, bukan detail", () => {
    const r = aggregateAnswer("jumlah pengajuan per status", data, "KEMENTERIAN");
    expect(r?.status).toBe("found");
    expect(r?.reply).toContain("agregat");
    expect(r?.scopeNote).toContain("KEMENTERIAN");
  });

  it("VILLAGE dan INNOVATOR memakai data yang sudah di-scope route", () => {
    const scoped = { ...data, claims: [data.claims[1]] };
    const village = aggregateAnswer("jumlah pengajuan per status", scoped, "VILLAGE");
    expect(village?.reply).toContain("PENDING 1");
    expect(village?.scopeNote).toContain("desa Anda");
    const innovator = aggregateAnswer("jumlah pengajuan per status", scoped, "INNOVATOR");
    expect(innovator?.reply).toContain("PENDING 1");
    expect(innovator?.scopeNote).toContain("inovasi Anda");
  });

  it("pertanyaan klaim spesifik tidak diambil alih agregasi", () => {
    expect(aggregateAnswer("status pengajuan Desa Petir IrigasiKu", data, "ADMIN")).toBeNull();
  });

  it("ADMIN menghitung klaim per entitas yang disebut", () => {
    const r = aggregateAnswer("berapa pengajuan Desa Petir", data, "ADMIN");
    expect(r?.status).toBe("found");
    expect(r?.reply).toContain("APPROVED 1");
    expect(r?.reply).toContain("Total 1 pengajuan");
    expect(r?.reply).toContain("Petir");
  });

  it("role non-ADMIN tidak mendapat rekap entitas; retrieval detail yang menolak", () => {
    expect(aggregateAnswer("berapa pengajuan Desa Petir", data, "KEMENTERIAN")).toBeNull();
    expect(aggregateAnswer("berapa pengajuan Desa Petir", data, "VILLAGE")).toBeNull();
    expect(aggregateAnswer("berapa pengajuan Desa Petir", data, "INNOVATOR")).toBeNull();
  });

  it("menghitung jumlah desa dan inovator", () => {
    expect(aggregateAnswer("jumlah desa", data, "PUBLIC")?.reply).toContain("2 profil desa");
    expect(aggregateAnswer("berapa inovator", data, "PUBLIC")?.reply).toContain("3 profil inovator");
  });

  it("mengembalikan null untuk pertanyaan non-agregasi", () => {
    expect(aggregateAnswer("apa potensi Desa Petir?", data, "PUBLIC")).toBeNull();
  });
});
