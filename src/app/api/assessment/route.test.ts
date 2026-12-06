import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));

import { POST } from "./route";
import { resetRateLimits } from "@/lib/rate-limit";
import { listQuestions, resetMemoryForTests } from "@/server/store";

const request = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://kms.example/api/assessment", { method: "POST", headers: { "content-type": "application/json", host: "kms.example", ...headers }, body: JSON.stringify(body) });

beforeEach(() => {
  resetMemoryForTests();
  resetRateLimits();
  authMock.mockReset();
  authMock.mockResolvedValue(null);
});

describe("POST /api/assessment", () => {
  it("menghitung skor saat semua pertanyaan dijawab", async () => {
    const questions = await listQuestions();
    const res = await POST(request({ answers: questions.map((q) => ({ questionId: q.id, value: 3 })) }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(typeof body.totalScore).toBe("number");
    expect(["LOW", "MEDIUM", "HIGH"]).toContain(body.level);
    expect(body.saved).toBe(false);
  });

  it("menolak jawaban yang belum lengkap", async () => {
    const questions = await listQuestions();
    const res = await POST(request({ answers: [{ questionId: questions[0].id, value: 4 }] }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Semua pertanyaan wajib dijawab.");
  });

  it("menolak pertanyaan yang tidak dikenal", async () => {
    const questions = await listQuestions();
    const answers = questions.map((q) => ({ questionId: q.id, value: 2 }));
    answers.push({ questionId: "q_tidak_ada", value: 2 });
    const res = await POST(request({ answers }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Pertanyaan tidak dikenal.");
  });
});
