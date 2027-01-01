import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buatApp } from "../src/app.ts";
import { hariIniJakarta, tambahHari } from "../src/aturan/tanggal.ts";
import { pantauan } from "../src/data/pantauan.ts";
import { buatPesanan, daftarPesanan, terimaPesanan } from "../src/data/pesanan.ts";
import { tugasHarian } from "../src/data/tugas.ts";
import { bukaDb } from "../src/db/buka.ts";
import { isiContoh, tempoContoh } from "../src/db/contoh.ts";
import * as s from "../src/db/skema.ts";

describe("jatuh tempo contoh", () => {
  it("selalu masuk akal, pada tanggal apa pun", () => {
    for (let i = 0; i < 800; i++) {
      const hari = tambahHari("2027-01-01", i);
      const terlambat = tempoContoh(hari, -3);
      const hampir = tempoContoh(hari, 2);
      expect(terlambat < hari, hari).toBe(true);
      expect(hampir >= hari && hampir <= tambahHari(hari, 3), `${hari} ${hampir}`).toBe(true);
      for (const geser of [-12, -8, -3, -1, 2, 4, 6]) {
        expect(Number(tempoContoh(hari, geser).slice(8)), hari).toBeLessThanOrEqual(28);
      }
    }
  });
});

describe("tugas harian", () => {
  const KUNCI = "kunci-uji-yang-cukup-panjang";
  let database: Awaited<ReturnType<typeof bukaDb>>;
  const server: Server[] = [];

  const nyalakan = async (kunci?: string) => {
    const s = buatApp(database.db, kunci).listen(0, "127.0.0.1");
    server.push(s);
    await new Promise((siap) => s.once("listening", siap));
    return `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
  };

  beforeAll(async () => {
    database = await bukaDb();
    await isiContoh(database.db, hariIniJakarta());
  }, 60_000);
  afterAll(async () => {
    server.forEach((s) => s.close());
    await database.tutup();
  });

  // Tanggal-tanggal akhir bulan yang paling rawan.
  it.each(["2027-01-15", "2027-01-30", "2027-02-28", "2027-03-31", "2028-02-29"])(
    "pada %s selalu ada satu terlambat dan satu pengingat untuk Dimas",
    async (hari) => {
      await tugasHarian(database.db, hari);
      const { perlu, kamar } = await pantauan(database.db, hari);
      expect(perlu.terlambat.map((t) => t.nomor)).toEqual(["05"]);
      expect(kamar.find((k) => k.nomor === "02")!.keadaan).toBe("belum");
      // Tidak ada tagihan tambahan yang dibuat mundur.
      expect(await database.db.select().from(s.tagihan)).toHaveLength(7);
      const pesan = (await database.db.select().from(s.pengingat)).map((p) => p.pesan).join(" ");
      expect(pesan).toContain("Halo Dimas");
    },
    30_000,
  );

  it("menghapus jejak pengunjung", async () => {
    const hari = "2027-01-15";
    await tugasHarian(database.db, hari);
    await buatPesanan(database.db, { nomor: "03", tanggalMasuk: hari, nama: "Sinta", telepon: "0800-0000-0000" });
    const id = (await daftarPesanan(database.db)).find((p) => p.nomor === "03")!.id;
    await terimaPesanan(database.db, id);

    await tugasHarian(database.db, hari);
    expect((await daftarPesanan(database.db)).map((p) => p.nama)).toEqual(["Laras"]);
    expect((await database.db.select().from(s.pengguna)).map((p) => p.namaPengguna)).not.toContain("kamar03");
  });

  it("hanya bisa dipanggil dengan kunci yang benar", async () => {
    const alamat = await nyalakan(KUNCI);
    const panggil = (dari: string, kepala?: string) =>
      fetch(`${dari}/api/tugas-harian`, { headers: kepala ? { Authorization: kepala } : {} }).then((r) => r.status);

    expect(await panggil(alamat)).toBe(401);
    expect(await panggil(alamat, "Bearer salah")).toBe(401);
    expect(await panggil(alamat, KUNCI)).toBe(401);
    expect(await panggil(alamat, `Bearer ${KUNCI}`)).toBe(200);

    // Bila kunci belum diisi atau terlalu pendek, tidak ada yang bisa memanggil.
    expect(await panggil(await nyalakan(), "Bearer undefined")).toBe(401);
    expect(await panggil(await nyalakan("pendek"), "Bearer pendek")).toBe(401);
  }, 30_000);
});
