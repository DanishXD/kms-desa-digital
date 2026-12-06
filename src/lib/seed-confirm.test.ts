import { describe, expect, it } from "vitest";
import { seedAllowed } from "./seed-confirm";

describe("seedAllowed", () => {
  it("menolak tanpa konfirmasi eksplisit", () => {
    expect(seedAllowed({})).toBe(false);
    expect(seedAllowed({ SEED_CONFIRM: "no" })).toBe(false);
    expect(seedAllowed({ SEED_CONFIRM: "YES" })).toBe(false);
    expect(seedAllowed({ SEED_CONFIRM: "1" })).toBe(false);
  });

  it("mengizinkan hanya dengan SEED_CONFIRM=yes", () => {
    expect(seedAllowed({ SEED_CONFIRM: "yes" })).toBe(true);
  });
});
