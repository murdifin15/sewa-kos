import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buatApp } from "../src/app.ts";
import { hariIniJakarta, tambahHari } from "../src/aturan/tanggal.ts";
import { bukaDb } from "../src/db/buka.ts";
import { isiContoh } from "../src/db/contoh.ts";

let database: Awaited<ReturnType<typeof bukaDb>>;
let server: Server;
let alamat: string;
const besok = tambahHari(hariIniJakarta(), 1);

beforeAll(async () => {
  database = await bukaDb();
  await isiContoh(database.db, hariIniJakarta());
  server = buatApp(database.db).listen(0, "127.0.0.1");
  await new Promise((siap) => server.once("listening", siap));
  alamat = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}, 60_000);

afterAll(async () => {
  server.close();
  await database.tutup();
});

let pengunjung = 0;
async function minta(jalur: string, opsi: { isi?: unknown; cookie?: string; kirim?: boolean } = {}) {
  const res = await fetch(alamat + jalur, {
    method: opsi.kirim || opsi.isi !== undefined ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      // Tiap permintaan dianggap dari pengunjung lain, supaya batas pesanan tidak ikut teruji di sini.
      "X-Forwarded-For": `10.0.0.${++pengunjung % 250}`,
      ...(opsi.cookie && { Cookie: opsi.cookie }),
    },
    body: opsi.isi === undefined ? undefined : JSON.stringify(opsi.isi),
  });
  const teks = await res.text();
  return {
    status: res.status,
    data: teks ? JSON.parse(teks) : null,
    cookie: (res.headers.get("set-cookie") ?? "").split(";")[0]!,
  };
}

const pesan = (nomor: string, lain: Record<string, unknown> = {}) =>
  minta("/api/pesanan", { isi: { nomor, tanggalMasuk: besok, nama: "Sinta", telepon: "0800-0000-0000", ...lain } });
const statusKamar = async (nomor: string) => (await minta(`/api/kamar/${nomor}`)).data.status as string;
const pemilik = async () => (await minta("/api/coba", { isi: { peran: "pemilik" } })).cookie;
const idPesanan = async (cookie: string, nomor: string) =>
  (await minta("/api/pemilik/pesanan", { cookie })).data.find((p: { nomor: string }) => p.nomor === nomor).id as number;

describe("pesan kamar", () => {
  it("membuat kamar menjadi Dipesan", async () => {
    expect((await pesan("03")).status).toBe(201);
    expect(await statusKamar("03")).toBe("dipesan");
  });

  it("dua pesanan bersamaan untuk kamar yang sama: hanya satu berhasil", async () => {
    const hasil = await Promise.all([pesan("06", { nama: "Satu" }), pesan("06", { nama: "Dua" })]);
    expect(hasil.map((h) => h.status).sort()).toEqual([201, 409]);
    expect(hasil.find((h) => h.status === 409)!.data.pesan).toContain("baru saja dipesan");
  });

  it("menolak kamar yang sudah terisi atau tidak ada", async () => {
    expect((await pesan("01")).status).toBe(409);
    expect((await pesan("99")).status).toBe(404);
  });

  it("menolak isian yang salah", async () => {
    const salah = [
      { tanggalMasuk: tambahHari(hariIniJakarta(), -1) },
      { tanggalMasuk: tambahHari(hariIniJakarta(), 61) },
      { tanggalMasuk: "2027-02-30" },
      { nama: "  " },
      { nama: "a".repeat(41) },
      { telepon: "abc" },
    ];
    for (const lain of salah) expect((await pesan("11", lain)).status).toBe(400);
    expect(await statusKamar("11")).toBe("tersedia");
  });

  it("membatasi pesanan berulang dari satu pengunjung", async () => {
    const kirim = () =>
      fetch(`${alamat}/api/pesanan`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Forwarded-For": "10.9.9.9" },
        body: JSON.stringify({ nomor: "01", tanggalMasuk: besok, nama: "Sinta", telepon: "0800-0000-0000" }),
      });
    for (let i = 0; i < 5; i++) expect((await kirim()).status).toBe(409);
    expect((await kirim()).status).toBe(429);
  });
});

describe("pemilik menerima atau menolak", () => {
  it("hanya pemilik yang bisa", async () => {
    const penghuni = (await minta("/api/coba", { isi: { peran: "penghuni" } })).cookie;
    for (const jalur of ["/api/pemilik/pesanan", "/api/pemilik/pesanan/1/terima", "/api/pemilik/pesanan/1/tolak"]) {
      const kirim = jalur !== "/api/pemilik/pesanan";
      expect((await minta(jalur, { kirim })).status).toBe(401);
      expect((await minta(jalur, { kirim, cookie: penghuni })).status).toBe(403);
    }
  });

  it("menolak membuat kamar tersedia lagi", async () => {
    const cookie = await pemilik();
    const id = await idPesanan(cookie, "03");
    expect((await minta(`/api/pemilik/pesanan/${id}/tolak`, { cookie, kirim: true })).status).toBe(204);
    expect(await statusKamar("03")).toBe("tersedia");
    // Yang sudah ditolak tidak bisa diterima.
    expect((await minta(`/api/pemilik/pesanan/${id}/terima`, { cookie, kirim: true })).status).toBe(409);
  });

  it("menerima membuat akun, lalu penghuni menyetujui kontrak", async () => {
    const cookie = await pemilik();
    const id = await idPesanan(cookie, "09");
    const terima = await minta(`/api/pemilik/pesanan/${id}/terima`, { cookie, kirim: true });
    expect(terima.data).toMatchObject({ namaPengguna: "kamar09", pin: expect.stringMatching(/^\d{6}$/) });
    expect((await minta(`/api/pemilik/pesanan/${id}/terima`, { cookie, kirim: true })).status).toBe(409);
    expect(await statusKamar("09")).toBe("dipesan");

    const masuk = await minta("/api/masuk", { isi: { namaPengguna: "kamar09", sandi: terima.data.pin } });
    expect(masuk.status).toBe(200);
    const sebelum = await minta("/api/penghuni/kamar", { cookie: masuk.cookie });
    expect(sebelum.data.kamar).toMatchObject({ nomor: "09", uangMuka: 300_000, kontrakDisetujuiPada: null });

    expect((await minta("/api/penghuni/kontrak", { cookie: masuk.cookie, kirim: true })).status).toBe(204);
    expect((await minta("/api/penghuni/kontrak", { cookie: masuk.cookie, kirim: true })).status).toBe(409);
    expect(await statusKamar("09")).toBe("terisi");
    const daftar = (await minta("/api/pemilik/pesanan", { cookie })).data;
    expect(daftar.map((p: { nomor: string }) => p.nomor)).not.toContain("09");
  });

  it("PIN pengganti membuat PIN lama tidak berlaku", async () => {
    await pesan("12");
    const cookie = await pemilik();
    const id = await idPesanan(cookie, "12");
    const lama = (await minta(`/api/pemilik/pesanan/${id}/terima`, { cookie, kirim: true })).data;
    const baru = (await minta(`/api/pemilik/pesanan/${id}/pin`, { cookie, kirim: true })).data;
    const coba = (sandi: string) => minta("/api/masuk", { isi: { namaPengguna: baru.namaPengguna, sandi } });

    if (lama.pin !== baru.pin) expect((await coba(lama.pin)).status).toBe(401);
    expect((await coba(baru.pin)).status).toBe(200);
  });
});

describe("alamat tagihan", () => {
  it("hanya untuk peran yang sesuai", async () => {
    const pemilikMasuk = await pemilik();
    const penghuni = (await minta("/api/coba", { isi: { peran: "penghuni" } })).cookie;
    expect((await minta("/api/penghuni/tagihan")).status).toBe(401);
    expect((await minta("/api/penghuni/tagihan", { cookie: pemilikMasuk })).status).toBe(403);
    expect((await minta("/api/pemilik/tagihan", { cookie: penghuni })).status).toBe(403);
    expect((await minta("/api/pemilik/meteran", { cookie: penghuni, isi: {} })).status).toBe(403);
    expect((await minta("/api/pemilik/meteran", { cookie: pemilikMasuk, isi: { angka: "x" } })).status).toBe(400);
  });

  it("penghuni hanya melihat dan membayar tagihannya sendiri", async () => {
    const dimas = (await minta("/api/coba", { isi: { peran: "penghuni" } })).cookie;
    const { tagihan } = (await minta("/api/penghuni/tagihan", { cookie: dimas })).data;
    expect(new Set(tagihan.map((t: { nomor: string }) => t.nomor))).toEqual(new Set(["02"]));

    const semua = (await minta("/api/pemilik/tagihan", { cookie: await pemilik() })).data.tagihan;
    const lain = semua.find((t: { nomor: string; status: string }) => t.nomor !== "02" && t.status !== "lunas");
    const bayar = (id: number, cara = "qris") => minta(`/api/penghuni/tagihan/${id}/bayar`, { cookie: dimas, isi: { cara } });
    expect((await bayar(lain.id)).status).toBe(409);
    expect((await bayar(tagihan[0].id, "tunai")).status).toBe(400);
    expect((await bayar(tagihan[0].id)).status).toBe(204);
    expect((await bayar(tagihan[0].id)).status).toBe(409);
  });
});
