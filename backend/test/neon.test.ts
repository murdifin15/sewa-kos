// Menguji jalur tayang: driver Postgres sungguhan, dengan PGlite berperan sebagai server.
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { daftarKamar } from "../src/data/kamar.ts";
import { kamarSaya, setujuiKontrak } from "../src/data/penghuni.ts";
import { buatPesanan, daftarPesanan, gantiPin, terimaPesanan, tolakPesanan } from "../src/data/pesanan.ts";
import { cariPengguna } from "../src/data/akun.ts";
import { tugasHarian } from "../src/data/tugas.ts";
import { buatKeluhan, daftarKeluhan, keluhanSaya, ubahKeluhan } from "../src/data/keluhan.ts";
import { bayarTagihan, catatMeteran, perbaruiTagihan, tagihanSaya } from "../src/data/tagihan.ts";
import * as skema from "../src/db/skema.ts";
import { MIGRASI } from "../src/db/buka.ts";
import { isiBilaKosong } from "../src/db/contoh.ts";
import { bukaNeon } from "../src/db/neon.ts";

const server = new PGLiteSocketServer({ db: new PGlite(), host: "127.0.0.1", port: 0 });
let neon: ReturnType<typeof bukaNeon>;

beforeAll(async () => {
  await server.start();
  neon = bukaNeon(`postgresql://postgres@${server.getServerConn()}/postgres`);
  neon.kolam.options.max = 1; // PGlite hanya melayani satu sambungan
  await migrate(neon.db, { migrationsFolder: MIGRASI });
}, 60_000);

afterAll(async () => {
  await neon.kolam.end();
  await server.stop();
});

describe("database saat tayang", () => {
  it("diisi sekali saja", async () => {
    expect(await isiBilaKosong(neon.db, "2027-01-10")).toBe(true);
    expect(await isiBilaKosong(neon.db, "2027-01-10")).toBe(false);
    expect(await daftarKamar(neon.db)).toHaveLength(12);
  });

  it("menjalankan booking dari pesan sampai kontrak", async () => {
    const isi = { nomor: "03", tanggalMasuk: "2027-01-11", nama: "Sinta", telepon: "0800-0000-0000" };
    expect(await buatPesanan(neon.db, isi)).toBe("dibuat");
    expect(await buatPesanan(neon.db, isi)).toBe("sudah-diambil");

    const id = (await daftarPesanan(neon.db)).find((p) => p.nomor === "03")!.id;
    const akun = await terimaPesanan(neon.db, id);
    expect(akun?.namaPengguna).toBe("kamar03");
    expect((await gantiPin(neon.db, id))?.namaPengguna).toBe("kamar03");
    expect(await tolakPesanan(neon.db, id)).toBe(false);

    const pengguna = await cariPengguna(neon.db, "kamar03");
    expect(await setujuiKontrak(neon.db, pengguna!.id)).toBe(true);
    expect((await kamarSaya(neon.db, pengguna!.id))?.kontrakDisetujuiPada).toBeTruthy();
  });

  it("menerbitkan dan membayar tagihan", async () => {
    await perbaruiTagihan(neon.db, "2027-01-11");
    expect(await catatMeteran(neon.db, { nomor: "03", periode: "2027-01-01", angka: 500 }, "2027-01-11")).toBe("dicatat");
    const { id } = (await cariPengguna(neon.db, "kamar03"))!;
    const { tagihan } = await tagihanSaya(neon.db, id, "2027-01-11");
    expect(tagihan[0]).toMatchObject({ total: 400_000, status: "belum" });
    expect(tagihan[0]!.pengingat).toContain("Sinta");
    expect(await bayarTagihan(neon.db, id, tagihan[0]!.id, "dompet")).toBe(true);
  });

  it("melapor dan menindak kerusakan", async () => {
    const { id } = (await cariPengguna(neon.db, "kamar03"))!;
    expect(await buatKeluhan(neon.db, id, { jenis: "ac", keterangan: "Tidak dingin." })).toBe("dibuat");
    const [laporan] = await daftarKeluhan(neon.db);
    expect(await ubahKeluhan(neon.db, laporan!.id, { status: "dikerjakan", teknisi: "Pak Harun" })).toBe(true);
    expect(await keluhanSaya(neon.db, id)).toMatchObject([{ jenis: "ac", status: "dikerjakan" }]);
  });

  it("mengembalikan data contoh", async () => {
    await tugasHarian(neon.db, "2027-01-20");
    expect(await daftarKamar(neon.db)).toHaveLength(12);
    expect(await cariPengguna(neon.db, "kamar03")).toBeFalsy();
    expect(await daftarKeluhan(neon.db)).toHaveLength(2);
  });

  // Indeks unik adalah penjaga terakhir, jadi kodenya harus terbaca juga lewat driver ini.
  it("menolak pesanan aktif kedua di tingkat database", async () => {
    const [pertama] = await neon.db.select().from(skema.pesanan);
    const ganda = { ...pertama!, id: undefined, status: "baru" as const };
    await neon.db.insert(skema.pesanan).values({ ...ganda, kamarId: 12 });
    await expect(neon.db.insert(skema.pesanan).values({ ...ganda, kamarId: 12 })).rejects.toMatchObject({
      cause: { code: "23505" },
    });
  });
});
