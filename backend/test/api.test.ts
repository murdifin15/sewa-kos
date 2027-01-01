import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buatApp } from "../src/app.ts";
import { bukaDb } from "../src/db/buka.ts";
import { isiContoh } from "../src/db/contoh.ts";
import * as s from "../src/db/skema.ts";
import type { KamarUmum } from "../src/data/kamar.ts";

let database: Awaited<ReturnType<typeof bukaDb>>;
let server: Server;
let alamat: string;

beforeAll(async () => {
  database = await bukaDb();
  await isiContoh(database.db, "2027-01-10");
  server = buatApp(database.db).listen(0, "127.0.0.1");
  await new Promise((siap) => server.once("listening", siap));
  alamat = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}, 60_000);

afterAll(async () => {
  server.close();
  await database.tutup();
});

const ambil = async (jalur: string) => {
  const res = await fetch(alamat + jalur);
  return { status: res.status, teks: await res.text() };
};

describe("daftar kamar", () => {
  it("berisi 12 kamar dengan status sesuai data contoh", async () => {
    const kamar = JSON.parse((await ambil("/api/kamar")).teks) as KamarUmum[];
    const nomor = (status: string) => kamar.filter((k) => k.status === status).map((k) => k.nomor);

    expect(kamar).toHaveLength(12);
    expect(nomor("terisi")).toEqual(["01", "02", "04", "05", "07", "08", "10"]);
    expect(nomor("dipesan")).toEqual(["09"]);
    expect(nomor("tersedia")).toEqual(["03", "06", "11", "12"]);
  });

  it("tidak membocorkan nama penghuni, pemesan, atau nomor telepon", async () => {
    const semua = (await ambil("/api/kamar")).teks + (await ambil("/api/kamar/09")).teks + (await ambil("/api/kos")).teks;
    for (const rahasia of ["Rani", "Bayu", "Laras", "0800", "sandi"]) expect(semua).not.toContain(rahasia);
  });

  it("menyebut harga mulai dari tipe termurah", async () => {
    expect(JSON.parse((await ambil("/api/kos")).teks).hargaMulai).toBe(700_000);
  });

  it("menjawab 404 untuk kamar dan alamat yang tidak ada", async () => {
    for (const jalur of ["/api/kamar/99", "/api/kamar/abc", "/api/lain"]) {
      expect((await ambil(jalur)).status).toBe(404);
    }
  });
});

describe("database", () => {
  it("menolak pesanan aktif kedua untuk kamar yang sama", async () => {
    const [kamar09] = (await database.db.select().from(s.kamar)).filter((k) => k.nomor === "09");
    const kedua = database.db.insert(s.pesanan).values({
      kamarId: kamar09!.id,
      nama: "Orang kedua",
      telepon: "0800-1111-1111",
      tanggalMasuk: "2027-02-01",
      uangMuka: 300_000,
    });
    await expect(kedua).rejects.toThrow();
  });
});
