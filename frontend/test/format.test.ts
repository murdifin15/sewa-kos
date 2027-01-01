import { describe, expect, it } from "vitest";
import { rupiah, tanggal } from "../src/format.ts";

describe("rupiah", () => {
  it("memakai titik sebagai pemisah ribuan", () => {
    expect(rupiah(700_000)).toBe("Rp700.000");
    expect(rupiah(1_285_500)).toBe("Rp1.285.500");
  });
});

describe("tanggal", () => {
  it("ditulis dengan nama bulan Indonesia", () => {
    expect(tanggal("2026-10-08")).toBe("8 Oktober 2026");
  });
});
