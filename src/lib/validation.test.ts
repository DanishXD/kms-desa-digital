import { describe, expect, it } from "vitest";
import { registerSchema, assessmentSubmitSchema, innovationPatchSchema } from "./validation";

const base = { name: "Warga Desa", email: "warga@desa.id", role: "VILLAGE" as const };

describe("registerSchema", () => {
  it("menolak kata sandi di bawah 8 karakter", () => {
    const parsed = registerSchema.safeParse({ ...base, password: "1234567" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(parsed.error.issues[0]?.message).toBe("Kata sandi minimal 8 karakter");
  });

  it("menerima kata sandi 8 karakter", () => {
    expect(registerSchema.safeParse({ ...base, password: "12345678" }).success).toBe(true);
  });

  it("menolak peran di luar INNOVATOR/VILLAGE", () => {
    expect(registerSchema.safeParse({ ...base, password: "12345678", role: "ADMIN" }).success).toBe(false);
  });
});

describe("assessmentSubmitSchema", () => {
  const answers = (n: number) => Array.from({ length: n }, (_, i) => ({ questionId: `q${i}`, value: 2 }));

  it("menolak lebih dari 20 jawaban", () => {
    expect(assessmentSubmitSchema.safeParse({ answers: answers(21) }).success).toBe(false);
  });

  it("menolak questionId yang berulang", () => {
    const dup = [{ questionId: "q1", value: 2 }, { questionId: "q1", value: 3 }];
    expect(assessmentSubmitSchema.safeParse({ answers: dup }).success).toBe(false);
  });
});

describe("innovationPatchSchema", () => {
  it("membuang kolom yang tidak boleh diubah pengguna", () => {
    const parsed = innovationPatchSchema.safeParse({ title: "Inovasi contoh baru", innovatorId: "n_lain", slug: "paksa" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toHaveProperty("title");
      expect(parsed.data).not.toHaveProperty("innovatorId");
      expect(parsed.data).not.toHaveProperty("slug");
    }
  });

  it("tidak mengisi field apa pun saat patch kosong", () => {
    const parsed = innovationPatchSchema.parse({});
    expect(parsed).toEqual({});
  });

  it("menolak deskripsi di atas 5000 karakter", () => {
    expect(innovationPatchSchema.safeParse({ description: "a".repeat(5001) }).success).toBe(false);
    expect(innovationPatchSchema.safeParse({ description: "a".repeat(5000) }).success).toBe(true);
  });

  it("menolak field teks lain di atas 2000 karakter", () => {
    expect(innovationPatchSchema.safeParse({ problem: "a".repeat(2001) }).success).toBe(false);
    expect(innovationPatchSchema.safeParse({ problem: "a".repeat(2000) }).success).toBe(true);
  });

  it("memvalidasi status dengan enum", () => {
    expect(innovationPatchSchema.safeParse({ status: "PUBLISHED" }).success).toBe(true);
    expect(innovationPatchSchema.safeParse({ status: "HACKED" }).success).toBe(false);
  });
});
