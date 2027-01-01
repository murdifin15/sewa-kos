import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buatApp } from "../src/app.ts";
import { bukaDb } from "../src/db/buka.ts";
import { isiContoh } from "../src/db/contoh.ts";

let database: Awaited<ReturnType<typeof bukaDb>>;
let server: Server;
let alamat: string;
let pemilik: string;
let dimas: string; // penghuni kamar 02

async function minta(jalur: string, cookie?: string, isi?: unknown) {
  const res = await fetch(alamat + jalur, {
    method: isi === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json", ...(cookie && { Cookie: cookie }) },
    body: isi === undefined ? undefined : JSON.stringify(isi),
  });
  const teks = await res.text();
  return {
    status: res.status,
    data: teks ? JSON.parse(teks) : null,
    cookie: (res.headers.get("set-cookie") ?? "").split(";")[0]!,
  };
}

beforeAll(async () => {
  database = await bukaDb();
  await isiContoh(database.db, "2027-01-01");
  server = buatApp(database.db).listen(0, "127.0.0.1");
  await new Promise((siap) => server.once("listening", siap));
  alamat = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  pemilik = (await minta("/api/coba", undefined, { peran: "pemilik" })).cookie;
  dimas = (await minta("/api/coba", undefined, { peran: "penghuni" })).cookie;
}, 60_000);

afterAll(async () => {
  server.close();
  await database.tutup();
});

const milikDimas = async () => (await minta("/api/penghuni/keluhan", dimas)).data as Record<string, unknown>[];
const semua = async () => (await minta("/api/pemilik/keluhan", pemilik)).data as Record<string, any>[];
const lapor = (isi: unknown) => minta("/api/penghuni/keluhan", dimas, isi);

describe("lapor kerusakan", () => {
  it("penghuni hanya melihat laporannya sendiri", async () => {
    expect((await semua()).map((k) => k.nomor).sort()).toEqual(["02", "05"]);
    const punya = await milikDimas();
    expect(punya).toHaveLength(1);
    expect(punya[0]).toMatchObject({ jenis: "air", status: "dikerjakan", teknisi: "Pak Harun" });
    expect(JSON.stringify(punya)).not.toContain("AC menyala");
  });

  it("peran lain ditolak", async () => {
    expect((await minta("/api/penghuni/keluhan")).status).toBe(401);
    expect((await minta("/api/penghuni/keluhan", pemilik)).status).toBe(403);
    expect((await minta("/api/pemilik/keluhan", dimas)).status).toBe(403);
    expect((await minta("/api/pemilik/keluhan/1", dimas, { status: "selesai" })).status).toBe(403);
  });

  it("menolak isian yang salah", async () => {
    expect((await lapor({ jenis: "atap", keterangan: "Bocor" })).status).toBe(400);
    expect((await lapor({ jenis: "air", keterangan: "   " })).status).toBe(400);
    expect((await lapor({ jenis: "air", keterangan: "a".repeat(201) })).status).toBe(400);
    expect(await milikDimas()).toHaveLength(1);
  });

  it("pemilik mengerjakan lalu menyelesaikan, dan penghuni melihat statusnya", async () => {
    expect((await lapor({ jenis: "listrik", keterangan: "Lampu kamar mati." })).status).toBe(201);
    const { id } = (await semua())[0]!;
    const ubah = (isi: unknown) => minta(`/api/pemilik/keluhan/${id}`, pemilik, isi);

    expect((await ubah({ status: "selesai" })).status).toBe(409); // belum dikerjakan
    expect((await ubah({ status: "dikerjakan", teknisi: " " })).status).toBe(400);
    expect((await ubah({ status: "dikerjakan", teknisi: "Pak Harun" })).status).toBe(204);
    expect((await ubah({ status: "dikerjakan", teknisi: "Orang lain" })).status).toBe(409);
    expect((await ubah({ status: "selesai" })).status).toBe(204);
    expect((await milikDimas())[0]).toMatchObject({ status: "selesai", teknisi: "Pak Harun" });
  });

  it("membatasi laporan yang belum selesai", async () => {
    // Satu laporan air dari data contoh masih dikerjakan.
    for (let i = 0; i < 4; i++) expect((await lapor({ jenis: "lainnya", keterangan: `Uji ${i}` })).status).toBe(201);
    expect((await lapor({ jenis: "lainnya", keterangan: "Satu lagi" })).status).toBe(429);
  });
});
