import { describe, expect, it } from "vitest";
import { parsePositiveInt } from "./query";

describe("parsePositiveInt", () => {
  it("mengembalikan fallback untuk nilai kosong atau bukan angka", () => {
    expect(parsePositiveInt(undefined, 1)).toBe(1);
    expect(parsePositiveInt("", 1)).toBe(1);
    expect(parsePositiveInt("abc", 1)).toBe(1);
    expect(parsePositiveInt("1.5", 1)).toBe(1);
    expect(parsePositiveInt("-3", 1)).toBe(1);
    expect(parsePositiveInt("0", 1)).toBe(1);
  });

  it("membaca angka valid dan memotong di batas maksimum", () => {
    expect(parsePositiveInt("3", 1)).toBe(3);
    expect(parsePositiveInt(" 12 ", 1)).toBe(12);
    expect(parsePositiveInt("999", 1, 48)).toBe(48);
    expect(parsePositiveInt("9007199254740993", 1)).toBe(1);
  });
});
