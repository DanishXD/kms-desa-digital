import { describe, expect, it } from "vitest";
import { canListAllInnovations, claimFilterFor, isKnownRole } from "./access";

describe("claimFilterFor", () => {
  it("ADMIN melihat semua klaim", () => {
    expect(claimFilterFor({ role: "ADMIN", villageId: "v_1", innovatorId: "n_1" })).toEqual({ all: true });
  });

  it("VILLAGE hanya melihat klaim desanya", () => {
    expect(claimFilterFor({ role: "VILLAGE", villageId: "v_1" })).toEqual({ all: false, villageId: "v_1" });
  });

  it("INNOVATOR hanya melihat klaim untuk inovasinya", () => {
    expect(claimFilterFor({ role: "INNOVATOR", innovatorId: "n_1" })).toEqual({ all: false, innovatorId: "n_1" });
  });

  it("VILLAGE tanpa villageId tetap fail-closed", () => {
    expect(claimFilterFor({ role: "VILLAGE" })).toEqual({ all: false });
  });

  it("INNOVATOR tanpa innovatorId tetap fail-closed", () => {
    expect(claimFilterFor({ role: "INNOVATOR" })).toEqual({ all: false });
  });

  it("KEMENTERIAN bersifat read-only tanpa scope klaim", () => {
    expect(claimFilterFor({ role: "KEMENTERIAN" })).toEqual({ all: false });
  });

  it("peran tak dikenal tidak mendapat scope", () => {
    expect(claimFilterFor({ role: "UNKNOWN", villageId: "v_1" })).toEqual({ all: false });
  });
});

describe("isKnownRole", () => {
  it("hanya menerima empat peran aplikasi", () => {
    expect(isKnownRole("ADMIN")).toBe(true);
    expect(isKnownRole("VILLAGE")).toBe(true);
    expect(isKnownRole("HACKER")).toBe(false);
    expect(isKnownRole(undefined)).toBe(false);
  });
});

describe("canListAllInnovations", () => {
  it("hanya ADMIN yang boleh melihat seluruh katalog", () => {
    expect(canListAllInnovations("ADMIN")).toBe(true);
    expect(canListAllInnovations("INNOVATOR")).toBe(false);
    expect(canListAllInnovations("VILLAGE")).toBe(false);
    expect(canListAllInnovations("KEMENTERIAN")).toBe(false);
    expect(canListAllInnovations(undefined)).toBe(false);
  });
});
