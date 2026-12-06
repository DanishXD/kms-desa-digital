import { describe, expect, it } from "vitest";
import { isSameOrigin } from "./origin";

const headers = (init: Record<string, string>) => new Headers(init);

describe("isSameOrigin", () => {
  it("menerima request tanpa Origin (klien non-browser)", () => {
    expect(isSameOrigin(headers({ host: "kms-desa-digital.vercel.app" }))).toBe(true);
  });

  it("menerima Origin yang host-nya sama", () => {
    expect(isSameOrigin(headers({ origin: "https://kms-desa-digital.vercel.app", host: "kms-desa-digital.vercel.app" }))).toBe(true);
  });

  it("menolak Origin host lain", () => {
    expect(isSameOrigin(headers({ origin: "https://evil.example", host: "kms-desa-digital.vercel.app" }))).toBe(false);
  });

  it("menolak Origin null dan nilai rusak", () => {
    expect(isSameOrigin(headers({ origin: "null", host: "localhost:3000" }))).toBe(false);
    expect(isSameOrigin(headers({ origin: "bukan url", host: "localhost:3000" }))).toBe(false);
  });

  it("menolak bila Host tidak ada", () => {
    expect(isSameOrigin(headers({ origin: "https://kms-desa-digital.vercel.app" }))).toBe(false);
  });
});
