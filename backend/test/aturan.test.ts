import { describe, expect, it } from "vitest";
import { acakSandi, cocokSandi } from "../src/aturan/sandi.ts";
import { statusKamar } from "../src/aturan/status.ts";
import { awalBulan, hariIniJakarta, jatuhTempo } from "../src/aturan/tanggal.ts";

describe("status kamar", () => {
  it("tersedia bila tidak ada hunian dan pesanan", () => {
    expect(statusKamar({ hunian: null, pesananAktif: false })).toBe("tersedia");
  });

  it("dipesan bila ada pesanan aktif atau kontrak belum disetujui", () => {
    expect(statusKamar({ hunian: null, pesananAktif: true })).toBe("dipesan");
    expect(statusKamar({ hunian: { kontrakDisetujui: false }, pesananAktif: false })).toBe("dipesan");
  });

  it("terisi bila kontrak sudah disetujui", () => {
    expect(statusKamar({ hunian: { kontrakDisetujui: true }, pesananAktif: false })).toBe("terisi");
  });
});

describe("tanggal", () => {
  it("memakai hari di Jakarta, bukan hari di UTC", () => {
    expect(hariIniJakarta(new Date("2027-01-31T18:00:00Z"))).toBe("2027-02-01");
  });

  it("menggeser bulan melewati pergantian tahun", () => {
    expect(awalBulan("2027-01-15", -1)).toBe("2026-12-01");
    expect(awalBulan("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("menganggap tanggal 29 sampai 31 sebagai 28", () => {
    expect(jatuhTempo("2027-02-01", "2026-10-31")).toBe("2027-02-28");
    expect(jatuhTempo("2027-03-01", "2026-10-05")).toBe("2027-03-05");
  });
});

describe("sandi", () => {
  it("tidak disimpan apa adanya, dan hanya cocok dengan sandi yang benar", async () => {
    const tersimpan = await acakSandi("sandi-uji");
    expect(tersimpan).not.toContain("sandi-uji");
    expect(await cocokSandi("sandi-uji", tersimpan)).toBe(true);
    expect(await cocokSandi("sandi-lain", tersimpan)).toBe(false);
    expect(await cocokSandi("sandi-uji", "rusak")).toBe(false);
  });
});
