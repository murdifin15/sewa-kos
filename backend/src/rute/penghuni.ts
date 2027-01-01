// Semua alamat di sini hanya untuk penghuni yang sudah masuk.
import { Router } from "express";
import type { Pengguna } from "../data/akun.ts";
import { kamarSaya, setujuiKontrak } from "../data/penghuni.ts";
import type { Db } from "../db/jenis.ts";
import { wajibPeran } from "./sesi.ts";

export function rutePenghuni(db: Db) {
  const rute = Router();
  rute.use(wajibPeran(db, "penghuni"));

  rute.get("/kamar", async (_req, res) => {
    res.json({ kamar: await kamarSaya(db, (res.locals.pengguna as Pengguna).id) });
  });

  rute.post("/kontrak", async (_req, res) => {
    if (await setujuiKontrak(db, (res.locals.pengguna as Pengguna).id)) res.status(204).end();
    else res.status(409).json({ pesan: "Tidak ada kontrak yang menunggu persetujuan." });
  });

  return rute;
}
