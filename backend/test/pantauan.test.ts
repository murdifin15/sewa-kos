import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pantauan } from "../src/data/pantauan.ts";
import { perbaruiTagihan } from "../src/data/tagihan.ts";
import { bukaDb } from "../src/db/buka.ts";
import { isiContoh } from "../src/db/contoh.ts";

let database: Awaited<ReturnType<typeof bukaDb>>;

beforeAll(async () => {
  database = await bukaDb();
  await isiContoh(database.db, "2027-01-15");
}, 60_000);
afterAll(() => database.tutup());

const pada = async (hari: string) => {
  await perbaruiTagihan(database.db, hari);
  return pantauan(database.db, hari);
};

describe("pantauan pemilik", () => {
  it("menunjukkan status tiap kamar", async () => {
    const { kamar, terisi } = await pada("2027-01-15");
    const keadaan = Object.fromEntries(kamar.map((k) => [k.nomor, k.keadaan]));
    expect(terisi).toBe(7);
    expect(keadaan).toMatchObject({ "01": "lunas", "02": "belum", "03": "kosong", "05": "terlambat", "09": "dipesan" });
    expect(kamar.find((k) => k.nomor === "05")).toMatchObject({ nama: "Bayu", keluhan: 1, keluhanBaru: true });
    expect(kamar.find((k) => k.nomor === "02")).toMatchObject({ keluhan: 1, keluhanBaru: false });
    expect(kamar.find((k) => k.nomor === "09")).toMatchObject({ nama: "Laras", tagihan: null });
  });

  it("menghitung pemasukan bulan ini saja", async () => {
    expect((await pada("2027-01-15")).pemasukan).toEqual({ tagihan: 4_104_500, uangMuka: 300_000 });
    expect((await pantauan(database.db, "2026-12-15")).pemasukan).toEqual({ tagihan: 0, uangMuka: 0 });
  });

  it("mendaftar yang perlu ditindak sesuai tanggalnya", async () => {
    const awal = (await pada("2027-01-15")).perlu;
    expect(awal.pesanan).toEqual([{ nomor: "09", nama: "Laras" }]);
    expect(awal.keluhan).toEqual([{ nomor: "05", jenis: "ac" }]);
    expect(awal.terlambat).toMatchObject([{ nomor: "05", total: 1_285_500 }]);
    expect(awal.meteran).toEqual([]);

    // Sehari setelah jatuh tempo Dimas.
    const telat = await pada("2027-01-18");
    expect(telat.perlu.terlambat.map((t) => t.nomor).sort()).toEqual(["02", "05"]);
    expect(telat.kamar.find((k) => k.nomor === "02")!.keadaan).toBe("terlambat");

    // Tagihan Februari kamar 01 sudah waktunya, tetapi meterannya belum ada.
    expect((await pada("2027-02-01")).perlu.meteran.map((m) => m.nomor)).toContain("01");
  });
});
