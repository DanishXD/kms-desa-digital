import { describe, expect, it } from "vitest";
import { filterHref, paginate } from "./search";

describe("filterHref", () => {
  it("mengembalikan URL yang sama bila filter tidak berubah", () => {
    const current = new URLSearchParams("q=irigasi&page=2");
    expect(filterHref("/innovations", current, { q: "irigasi" })).toBe("/innovations?q=irigasi&page=2");
  });

  it("mereset halaman saat filter berubah", () => {
    const current = new URLSearchParams("q=irigasi&page=2");
    expect(filterHref("/innovations", current, { q: "kas" })).toBe("/innovations?q=kas");
  });

  it("menghapus filter kosong dan halaman", () => {
    const current = new URLSearchParams("q=irigasi&page=3");
    expect(filterHref("/innovations", current, { q: undefined })).toBe("/innovations");
  });

  it("tanpa query string mengembalikan pathname saja", () => {
    expect(filterHref("/innovations", "", { q: "" })).toBe("/innovations");
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 25 }, (_, i) => i);

  it("memotong daftar sesuai halaman", () => {
    const p = paginate(items, 2, 10);
    expect(p.items).toEqual(items.slice(10, 20));
    expect(p.totalPages).toBe(3);
    expect(p.total).toBe(25);
  });

  it("menjepit nomor halaman di luar rentang", () => {
    expect(paginate(items, 0, 10).page).toBe(1);
    expect(paginate(items, 99, 10).page).toBe(3);
    expect(paginate(items, Number.NaN, 10).page).toBe(1);
  });
});
