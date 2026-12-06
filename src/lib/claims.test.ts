import { describe, expect, it } from "vitest";
import { duplicateClaimToRemove } from "./claims";

describe("duplicateClaimToRemove", () => {
  it("tidak menghapus apa pun bila hanya satu klaim aktif", () => {
    expect(duplicateClaimToRemove(["cl_1"], "cl_1")).toBeNull();
  });

  it("mempertahankan klaim tertua dan menghapus create yang kalah", () => {
    expect(duplicateClaimToRemove(["cl_lama", "cl_baru"], "cl_baru")).toBe("cl_baru");
  });

  it("tidak menghapus create bila dialah yang tertua", () => {
    expect(duplicateClaimToRemove(["cl_baru", "cl_lain"], "cl_baru")).toBeNull();
  });
});
