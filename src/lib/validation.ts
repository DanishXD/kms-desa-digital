import { z } from "zod";

const TEXT_MAX = 2000;
const DESCRIPTION_MAX = 5000;
const ID_MAX = 64;

export const innovationStatusSchema = z.enum([
  "DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "REVISION_REQUIRED", "PUBLISHED",
]);

export const registerSchema = z.object({
  name: z.string().min(3, "Nama minimal 3 karakter").max(80),
  email: z.string().trim().toLowerCase().email("Email tidak valid").max(120),
  password: z.string().min(8, "Kata sandi minimal 8 karakter").max(72),
  role: z.enum(["INNOVATOR", "VILLAGE"]),
});

// Field konten inovasi. Batas panjang berlaku sama di create dan patch.
const contentShape = {
  title: z.string().min(5).max(120),
  shortDescription: z.string().min(10).max(300),
  description: z.string().min(30).max(DESCRIPTION_MAX),
  categoryId: z.string().min(1, "Kategori wajib dipilih").max(ID_MAX),
  problem: z.string().max(TEXT_MAX),
  solution: z.string().max(TEXT_MAX),
  benefits: z.string().max(TEXT_MAX),
  implementation: z.string().max(TEXT_MAX),
  technology: z.string().max(TEXT_MAX),
  requirements: z.string().max(TEXT_MAX),
  estimatedCost: z.string().max(TEXT_MAX),
  impact: z.string().max(TEXT_MAX),
};

/** Create: field opsional tetap diisi string kosong agar kolom Prisma konsisten. */
export const innovationSchema = z.object({
  ...contentShape,
  problem: contentShape.problem.optional().default(""),
  solution: contentShape.solution.optional().default(""),
  benefits: contentShape.benefits.optional().default(""),
  implementation: contentShape.implementation.optional().default(""),
  technology: contentShape.technology.optional().default(""),
  requirements: contentShape.requirements.optional().default(""),
  estimatedCost: contentShape.estimatedCost.optional().default(""),
  impact: contentShape.impact.optional().default(""),
});

/**
 * Patch: TIDAK memakai `.default("")`. Di Zod 4 `.partial()` tidak membuang
 * default di dalam field, sehingga patch status saja akan menimpa delapan
 * field teks menjadi string kosong. Semua field di sini murni opsional.
 */
export const innovationPatchSchema = z.object({
  title: contentShape.title.optional(),
  shortDescription: contentShape.shortDescription.optional(),
  description: contentShape.description.optional(),
  categoryId: contentShape.categoryId.optional(),
  problem: contentShape.problem.optional(),
  solution: contentShape.solution.optional(),
  benefits: contentShape.benefits.optional(),
  implementation: contentShape.implementation.optional(),
  technology: contentShape.technology.optional(),
  requirements: contentShape.requirements.optional(),
  estimatedCost: contentShape.estimatedCost.optional(),
  impact: contentShape.impact.optional(),
  status: innovationStatusSchema.optional(),
});

export const claimStatusSchema = z.enum(["PENDING", "REVIEWING", "APPROVED", "REJECTED", "CANCELLED"]);

export const claimSchema = z.object({
  innovationId: z.string().min(1).max(ID_MAX),
  message: z.string().min(10, "Ceritakan kebutuhan desa minimal 10 karakter").max(2000),
});

export const claimActionSchema = z.object({
  id: z.string().min(1).max(ID_MAX),
  action: z.enum(["REVIEWING", "APPROVED", "REJECTED", "CANCELLED"]),
  notes: z.string().max(1000).optional(),
});

export const assessmentSubmitSchema = z.object({
  answers: z.array(z.object({ questionId: z.string().min(1).max(ID_MAX), value: z.number().min(0).max(4) }))
    .min(1)
    .max(20)
    .refine((answers) => new Set(answers.map((a) => a.questionId)).size === answers.length, "Pertanyaan tidak boleh duplikat"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type InnovationInput = z.infer<typeof innovationSchema>;
