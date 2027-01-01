// Semua alamat di sini hanya untuk pemilik yang sudah masuk.
import { Router } from "express";
import { daftarKamar } from "../data/kamar.ts";
import type { Db } from "../db/jenis.ts";
import { wajibPeran } from "./sesi.ts";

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

  return rute;
}
