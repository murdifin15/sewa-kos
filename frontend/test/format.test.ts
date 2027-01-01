import { describe, expect, it } from "vitest";
import { rupiah } from "../src/format.ts";

describe("rupiah", () => {
  it("memakai titik sebagai pemisah ribuan", () => {
    expect(rupiah(700_000)).toBe("Rp700.000");
    expect(rupiah(1_285_500)).toBe("Rp1.285.500");
  });
});
