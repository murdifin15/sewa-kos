// Semua alamat di sini hanya untuk pemilik yang sudah masuk.
import { Router, type Request } from "express";
import { z } from "zod";
import { daftarKamar } from "../data/kamar.ts";
import { daftarPesanan, gantiPin, terimaPesanan, tolakPesanan } from "../data/pesanan.ts";
import type { Db } from "../db/jenis.ts";
import { wajibPeran } from "./sesi.ts";

const idPesanan = (req: Request) => z.coerce.number().int().positive().safeParse(req.params.id).data ?? 0;
const SUDAH_BERUBAH = { pesan: "Pesanan ini sudah berubah. Muat ulang halaman." };

export function rutePemilik(db: Db) {
  const rute = Router();
  rute.use(wajibPeran(db, "pemilik"));

  rute.get("/ringkasan", async (_req, res) => {
    const kamar = await daftarKamar(db);
    const jumlah = (status: string) => kamar.filter((k) => k.status === status).length;
    res.json({
      kamar: kamar.length,
      terisi: jumlah("terisi"),
      dipesan: jumlah("dipesan"),
      tersedia: jumlah("tersedia"),
    });
  });

  rute.get("/pesanan", async (_req, res) => {
    res.json(await daftarPesanan(db));
  });

  rute.post("/pesanan/:id/terima", async (req, res) => {
    const akun = await terimaPesanan(db, idPesanan(req));
    res.status(akun ? 200 : 409).json(akun ?? SUDAH_BERUBAH);
  });

  rute.post("/pesanan/:id/tolak", async (req, res) => {
    if (await tolakPesanan(db, idPesanan(req))) res.status(204).end();
    else res.status(409).json(SUDAH_BERUBAH);
  });

  rute.post("/pesanan/:id/pin", async (req, res) => {
    const akun = await gantiPin(db, idPesanan(req));
    res.status(akun ? 200 : 409).json(akun ?? SUDAH_BERUBAH);
  });

  return rute;
}
