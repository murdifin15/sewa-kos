import { eq } from "drizzle-orm";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buatApp } from "../src/app.ts";
import { acakSandi } from "../src/aturan/sandi.ts";
import { bukaDb } from "../src/db/buka.ts";
import { isiContoh } from "../src/db/contoh.ts";
import * as s from "../src/db/skema.ts";

let database: Awaited<ReturnType<typeof bukaDb>>;
let server: Server;
let alamat: string;

beforeAll(async () => {
  database = await bukaDb();
  await isiContoh(database.db, "2027-01-10");
  // Sandi uji untuk dua penghuni, supaya masuk lewat formulir bisa diuji.
  for (const nama of ["kamar01", "kamar02"]) {
    await database.db
      .update(s.pengguna)
      .set({ sandiAcak: await acakSandi(`uji-${nama}`) })
      .where(eq(s.pengguna.namaPengguna, nama));
  }
  server = buatApp(database.db).listen(0, "127.0.0.1");
  await new Promise((siap) => server.once("listening", siap));
  alamat = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}, 60_000);

afterAll(async () => {
  server.close();
  await database.tutup();
});

async function minta(jalur: string, opsi: { isi?: unknown; cookie?: string; kirim?: boolean; mentah?: string } = {}) {
  const res = await fetch(alamat + jalur, {
    method: opsi.kirim || opsi.isi !== undefined || opsi.mentah !== undefined ? "POST" : "GET",
    headers: { "Content-Type": "application/json", ...(opsi.cookie && { Cookie: opsi.cookie }) },
    body: opsi.mentah ?? (opsi.isi === undefined ? undefined : JSON.stringify(opsi.isi)),
  });
  const teks = await res.text();
  return {
    status: res.status,
    data: teks ? JSON.parse(teks) : null,
    setCookie: res.headers.get("set-cookie") ?? "",
    cookie: (res.headers.get("set-cookie") ?? "").split(";")[0]!,
    simpan: res.headers.get("cache-control"),
  };
}

const coba = async (peran: "pemilik" | "penghuni") => (await minta("/api/coba", { isi: { peran } })).cookie;

describe("peran diperiksa di server", () => {
  it("menolak yang belum masuk", async () => {
    for (const jalur of ["/api/penghuni/kamar", "/api/pemilik/ringkasan"]) {
      expect((await minta(jalur)).status).toBe(401);
      expect((await minta(jalur, { cookie: "sesi=karangan" })).status).toBe(401);
    }
  });

  it("pemilik ditolak di halaman penghuni, dan sebaliknya", async () => {
    const pemilik = await coba("pemilik");
    const penghuni = await coba("penghuni");

    expect((await minta("/api/pemilik/ringkasan", { cookie: pemilik })).data).toMatchObject({ terisi: 7, kamar: 12 });
    expect((await minta("/api/penghuni/kamar", { cookie: pemilik })).status).toBe(403);
    expect((await minta("/api/penghuni/kamar", { cookie: penghuni })).data.kamar.nomor).toBe("02");
    expect((await minta("/api/pemilik/ringkasan", { cookie: penghuni })).status).toBe(403);
  });

  it("tiap penghuni hanya mendapat kamarnya sendiri", async () => {
    for (const nomor of ["01", "02"]) {
      const masuk = await minta("/api/masuk", { isi: { namaPengguna: `kamar${nomor}`, sandi: `uji-kamar${nomor}` } });
      const jawab = await minta("/api/penghuni/kamar", { cookie: masuk.cookie });
      expect(jawab.data.kamar.nomor).toBe(nomor);
      expect(jawab.simpan).toBe("no-store");
    }
  });
});

describe("sesi", () => {
  it("cookie tidak bisa dibaca JavaScript, dan token tidak disimpan apa adanya", async () => {
    const masuk = await minta("/api/coba", { isi: { peran: "pemilik" } });
    expect(masuk.setCookie).toContain("HttpOnly");
    expect(masuk.setCookie).toContain("SameSite=Lax");
    const token = masuk.cookie.replace("sesi=", "");
    const disimpan = (await database.db.select().from(s.sesi)).map((b) => b.id);
    expect(disimpan).not.toContain(token);
  });

  it("tidak berlaku lagi setelah keluar", async () => {
    const cookie = await coba("pemilik");
    expect((await minta("/api/saya", { cookie })).data.pengguna.peran).toBe("pemilik");
    expect((await minta("/api/keluar", { cookie, kirim: true })).status).toBe(204);
    expect((await minta("/api/saya", { cookie })).data.pengguna).toBeNull();
    expect((await minta("/api/pemilik/ringkasan", { cookie })).status).toBe(401);
  });

  it("tidak berlaku lagi setelah kedaluwarsa", async () => {
    const cookie = await coba("pemilik");
    await database.db.update(s.sesi).set({ kedaluwarsa: new Date(Date.now() - 1000) });
    expect((await minta("/api/pemilik/ringkasan", { cookie })).status).toBe(401);
  });
});

describe("masuk", () => {
  it("menjawab sama untuk sandi salah dan nama yang tidak ada", async () => {
    const salah = await minta("/api/masuk", { isi: { namaPengguna: "kamar01", sandi: "salah" } });
    const tiada = await minta("/api/masuk", { isi: { namaPengguna: "hantu", sandi: "salah" } });
    expect(salah.status).toBe(401);
    expect(tiada.status).toBe(401);
    expect(tiada.data).toEqual(salah.data);
    expect(salah.setCookie).toBe("");
  });

  it("berhenti setelah lima percobaan, walau sandi berikutnya benar", async () => {
    const isi = { namaPengguna: "kamar02", sandi: "salah" };
    for (let i = 0; i < 5; i++) expect((await minta("/api/masuk", { isi })).status).toBe(401);
    expect((await minta("/api/masuk", { isi: { ...isi, sandi: "uji-kamar02" } })).status).toBe(429);

    // Setelah jeda berlalu, boleh mencoba lagi.
    await database.db.update(s.percobaanMasuk).set({ sampai: new Date(Date.now() - 1000) });
    expect((await minta("/api/masuk", { isi: { ...isi, sandi: "uji-kamar02" } })).status).toBe(200);
  });

  it("menolak isian yang kosong, rusak, atau terlalu besar", async () => {
    expect((await minta("/api/masuk", { isi: {} })).status).toBe(400);
    expect((await minta("/api/masuk", { mentah: "bukan json" })).status).toBe(400);
    expect((await minta("/api/masuk", { isi: { namaPengguna: "a".repeat(9000), sandi: "x" } })).status).toBe(413);
    expect((await minta("/api/coba", { isi: { peran: "admin" } })).status).toBe(400);
  });
});
