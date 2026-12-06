import { beforeEach, describe, expect, it } from "vitest";
import { buildKnowledgeNodes, resetKnowledgeCacheForTests } from "./rag-source";
import { createClaim, resetMemoryForTests } from "./store";

const sembalun = { id: "u_seed_5", email: "desa@sembalun.id", name: "Perangkat Desa Sembalun", role: "VILLAGE" as const, villageId: "v_seed_1" };

beforeEach(() => {
  resetMemoryForTests();
  resetKnowledgeCacheForTests();
});

describe("buildKnowledgeNodes", () => {
  it("node klaim tetap segar walau cache korpus publik aktif", async () => {
    const before = (await buildKnowledgeNodes()).filter((n) => n.collection === "claims").length;
    await createClaim(sembalun, "i_seed_0", "Kami ingin mencoba irigasi di sawah desa.");
    const after = (await buildKnowledgeNodes()).filter((n) => n.collection === "claims").length;
    expect(after).toBe(before + 1);
  });
});
