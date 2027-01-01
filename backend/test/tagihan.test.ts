import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  hitungTagihan,
  periodeBerikutnya,
  statusTagihan,
  tanggalTerbit,
  waktunyaPengingat,
} from "../src/aturan/tagihan.ts";
import { cariPengguna } from "../src/data/akun.ts";
import { setujuiKontrak } from "../src/data/penghuni.ts";
import { buatPesanan, daftarPesanan, terimaPesanan } from "../src/data/pesanan.ts";
import { bayarTagihan, catatMeteran, perbaruiTagihan, tagihanPemilik, tagihanSaya } from "../src/data/tagihan.ts";
import { bukaDb } from "../src/db/buka.ts";
import { isiContoh } from "../src/db/contoh.ts";
import * as s from "../src/db/skema.ts";

describe("aturan tagihan", () => {
  it("terbit 7 hari sebelum jatuh tempo, melewati pergantian bulan", () => {
    expect(tanggalTerbit("2027-02-01", "2026-11-03")).toBe("2027-01-27");
    expect(tanggalTerbit("2027-02-01", "2026-11-30")).toBe("2027-02-21"); // tanggal 30 dianggap 28
  });

  it("periode pertama mengikuti bulan masuk, lalu maju sebulan", () => {
    expect(periodeBerikutnya("2027-01-15", null)).toBe("2027-01-01");
    expect(periodeBerikutnya("2026-10-15", "2026-12-01")).toBe("2027-01-01");
  });

  it("menghitung listrik dan memotong uang muka", () => {
    expect(hitungTagihan({ sewa: 1_200_000, kwh: 57, uangMuka: 0 }).total).toBe(1_285_500);
    expect(hitungTagihan({ sewa: 700_000, kwh: 0, uangMuka: 300_000 })).toMatchObject({
      potonganUangMuka: 300_000,
      total: 400_000,
    });
  });

  it("terlambat baru sehari setelah jatuh tempo", () => {
    expect(statusTagihan(false, "2027-01-08", "2027-01-08")).toBe("belum");
    expect(statusTagihan(false, "2027-01-08", "2027-01-09")).toBe("terlambat");
    expect(statusTagihan(true, "2027-01-08", "2027-02-01")).toBe("lunas");
  });

  it("pengingat mulai H-3", () => {
    expect(waktunyaPengingat("2027-01-08", "2027-01-04")).toBe(false);
    expect(waktunyaPengingat("2027-01-08", "2027-01-05")).toBe(true);
  });
});

describe("tagihan di database", () => {
  let database: Awaited<ReturnType<typeof bukaDb>>;
  const idPengguna = async (nama: string) => (await cariPengguna(database.db, nama))!.id;

  beforeAll(async () => {
    database = await bukaDb();
    await isiContoh(database.db, "2027-01-15");
  }, 60_000);
  afterAll(() => database.tutup());

  it("tidak membuat tagihan mundur, dan aman diulang", async () => {
    await perbaruiTagihan(database.db, "2027-01-15");
    await perbaruiTagihan(database.db, "2027-01-15");
    expect(await database.db.select().from(s.tagihan)).toHaveLength(7);
    // Bayu yang sudah terlambat, dan Dimas yang jatuh tempo dua hari lagi.
    expect(await database.db.select().from(s.pengingat)).toHaveLength(2);
  });

  it("membuat pengingat H-3 sekali saja, hanya untuk yang belum lunas", async () => {
    const jumlah = async () => (await database.db.select().from(s.pengingat)).length;
    await perbaruiTagihan(database.db, "2027-01-17"); // tagihan Fajar jatuh tempo 21 Januari
    expect(await jumlah()).toBe(2);
    await perbaruiTagihan(database.db, "2027-01-18");
    await perbaruiTagihan(database.db, "2027-01-19");
    const semua = await database.db.select().from(s.pengingat);
    expect(semua).toHaveLength(3);
    expect(semua.map((p) => p.pesan).join(" ")).toContain(
      "Halo Fajar, tagihan kamar 08 untuk Januari 2027 sebesar Rp761.500",
    );
  });

  it("menunggu meteran, lalu terbit setelah dicatat", async () => {
    const dimas = await idPengguna("kamar02");
    const sebelum = await tagihanSaya(database.db, dimas, "2027-02-11");
    expect(sebelum.menunggu).toMatchObject({ periode: "2027-02-01", terbit: "2027-02-10", menungguMeteran: true });

    const catat = (angka: number) =>
      catatMeteran(database.db, { nomor: "02", periode: "2027-02-01", angka }, "2027-02-11");
    expect(await catat(1000)).toBe("lebih-kecil");
    expect(await catat(9999)).toBe("terlalu-besar");
    expect(await catat(1285)).toBe("dicatat"); // sebelumnya 1245
    expect(await catat(1285)).toBe("berubah");

    // Sebelum waktunya terbit, angkanya tersimpan dan terlihat oleh pemilik.
    await catatMeteran(database.db, { nomor: "08", periode: "2027-02-01", angka: 1900 }, "2027-02-11");
    const { meteran } = await tagihanPemilik(database.db, "2027-02-11");
    expect(meteran.find((m) => m.nomor === "08")).toMatchObject({ periode: "2027-02-01", angka: 1900 });

    const sesudah = await tagihanSaya(database.db, dimas, "2027-02-11");
    expect(sesudah.tagihan[0]).toMatchObject({ periode: "2027-02-01", kwh: 40, total: 760_000, status: "belum" });
    // Yang Januari belum dibayar, jadi sudah terlambat.
    expect(sesudah.tagihan[1]).toMatchObject({ periode: "2027-01-01", status: "terlambat" });
  });

  it("hanya bisa membayar tagihan sendiri, dan hanya sekali", async () => {
    const dimas = await idPengguna("kamar02");
    const bayu = await idPengguna("kamar05");
    const id = (await tagihanSaya(database.db, dimas, "2027-02-11")).tagihan[0]!.id;

    expect(await bayarTagihan(database.db, bayu, id, "qris")).toBe(false);
    expect(await bayarTagihan(database.db, dimas, id, "qris")).toBe(true);
    expect(await bayarTagihan(database.db, dimas, id, "qris")).toBe(false);
    const [baris] = await database.db.select().from(s.tagihan).where(eq(s.tagihan.id, id));
    expect(baris).toMatchObject({ status: "lunas", caraBayar: "qris" });
  });

  it("penghuni baru: tagihan pertama tanpa listrik dan dipotong uang muka", async () => {
    await buatPesanan(database.db, {
      nomor: "03",
      tanggalMasuk: "2027-02-10",
      nama: "Sinta",
      telepon: "0800-0000-0000",
    });
    const pesanan = (await daftarPesanan(database.db)).find((p) => p.nomor === "03")!;
    await terimaPesanan(database.db, pesanan.id);
    const sinta = await idPengguna("kamar03");

    // Sebelum kontrak disetujui tidak ada tagihan.
    expect((await tagihanPemilik(database.db, "2027-02-05")).meteran.map((m) => m.nomor)).not.toContain("03");
    await setujuiKontrak(database.db, sinta);

    await catatMeteran(database.db, { nomor: "03", periode: "2027-02-01", angka: 500 }, "2027-02-05");
    const { tagihan } = await tagihanSaya(database.db, sinta, "2027-02-05");
    expect(tagihan).toHaveLength(1);
    expect(tagihan[0]).toMatchObject({ kwh: 0, potonganUangMuka: 300_000, total: 400_000, jatuhTempo: "2027-02-10" });
  });
});
