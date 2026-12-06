import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));

import { POST } from "./route";
import { resetKnowledgeCacheForTests } from "@/server/rag-source";
import { resetMemoryForTests } from "@/server/store";

const request = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://kms.example/api/chat", { method: "POST", headers: { "content-type": "application/json", host: "kms.example", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });

beforeEach(() => {
  resetMemoryForTests();
  resetKnowledgeCacheForTests();
  authMock.mockReset();
  authMock.mockResolvedValue(null);
});

describe("POST /api/chat", () => {
  it("menjawab pencarian katalog tanpa sesi sebagai PUBLIC", async () => {
    const res = await POST(request({ message: "irigasi" }));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.role).toBe("PUBLIC");
    expect(typeof data.answer).toBe("string");
  });

  it("menolak Origin lintas situs", async () => {
    const res = await POST(request({ message: "irigasi" }, { origin: "https://evil.example" }));
    expect(res.status).toBe(403);
  });

  it("menolak body yang bukan JSON", async () => {
    const res = await POST(request("bukan json"));
    expect(res.status).toBe(400);
  });

  it("menolak body di atas 20 KB", async () => {
    const res = await POST(request({ message: "a".repeat(21 * 1024) }));
    expect(res.status).toBe(413);
  });

  it("meminta klarifikasi untuk pesan kosong", async () => {
    const res = await POST(request({ message: "" }));
    expect(res.status).toBe(200);
    expect((await res.json()).status).toBe("needs_clarification");
  });

  it("menjawab agregasi dari data loader yang sama", async () => {
    const res = await POST(request({ message: "berapa inovasi yang tayang?" }));
    const data = await res.json();
    expect(data.retrieval.mode).toBe("deterministic-aggregate");
    expect(data.answer).toMatch(/inovasi/);
  });
});
