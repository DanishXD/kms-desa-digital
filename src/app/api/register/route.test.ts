import { beforeEach, describe, expect, it } from "vitest";
import { POST } from "./route";
import { resetRateLimits } from "@/lib/rate-limit";
import { resetMemoryForTests } from "@/server/store";

const request = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://kms.example/api/register", { method: "POST", headers: { "content-type": "application/json", host: "kms.example", ...headers }, body: JSON.stringify(body) });

const valid = { name: "Warga Uji", email: "warga.uji@desa.id", password: "rahasia123", role: "VILLAGE" };

beforeEach(() => {
  resetMemoryForTests();
  resetRateLimits();
});

describe("POST /api/register", () => {
  it("mendaftarkan akun valid", async () => {
    const res = await POST(request(valid));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true });
  });

  it("menolak email duplikat tanpa memandang kapitalisasi", async () => {
    await POST(request(valid));
    resetRateLimits();
    const res = await POST(request({ ...valid, email: " WARGA.UJI@DESA.ID " }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Email sudah terdaftar.");
  });

  it("menolak kata sandi di bawah 8 karakter", async () => {
    const res = await POST(request({ ...valid, password: "1234567" }));
    expect(res.status).toBe(400);
  });

  it("menolak Origin lintas situs", async () => {
    const res = await POST(request(valid, { origin: "https://evil.example" }));
    expect(res.status).toBe(403);
  });
});
