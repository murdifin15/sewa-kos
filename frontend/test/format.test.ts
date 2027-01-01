import { describe, expect, it } from "vitest";
import { bulan, rupiah, tanggal, tanggalDari } from "../src/format.ts";

describe("rupiah", () => {
  it("memakai titik sebagai pemisah ribuan", () => {
    expect(rupiah(700_000)).toBe("Rp700.000");
    expect(rupiah(1_285_500)).toBe("Rp1.285.500");
  });
});

describe("tanggal", () => {
  it("ditulis dengan nama bulan Indonesia", () => {
    expect(tanggal("2026-10-08")).toBe("8 Oktober 2026");
    expect(bulan("2027-02-01")).toBe("Februari 2027");
  });

  it("memakai tanggal di Jakarta untuk waktu dari server", () => {
    expect(tanggalDari("2027-01-01T18:00:00.000Z")).toBe("2 Januari 2027");
  });
});
