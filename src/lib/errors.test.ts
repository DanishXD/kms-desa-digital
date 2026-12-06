import { describe, expect, it, vi } from "vitest";
import { AppError, isInconsistentQueryResult, isPrismaError, publicError } from "./errors";

describe("isPrismaError", () => {
  it("mengenali kode P2002", () => {
    expect(isPrismaError({ code: "P2002" }, "P2002")).toBe(true);
    expect(isPrismaError({ code: "P2025" }, "P2002")).toBe(false);
    expect(isPrismaError(new Error("biasa"), "P2002")).toBe(false);
  });
});

describe("isInconsistentQueryResult", () => {
  it("mengenali pesan relasi wajib yang hilang", () => {
    expect(isInconsistentQueryResult(new Error("Inconsistent query result: Field innovator is required to return data"))).toBe(true);
    expect(isInconsistentQueryResult(new Error("Connection closed"))).toBe(false);
  });
});

describe("publicError", () => {
  it("meneruskan pesan AppError apa adanya", () => {
    expect(publicError(new AppError("Inovasi tidak ditemukan.", 404))).toEqual({ message: "Inovasi tidak ditemukan.", status: 404 });
  });

  it("menyamarkan error internal dan mencatatnya", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(publicError(new Error("query gagal: password=rahasia"))).toEqual({ message: "Terjadi kesalahan. Coba lagi.", status: 500 });
    spy.mockRestore();
  });
});
