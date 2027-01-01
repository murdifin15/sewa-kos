// Semua alamat di sini hanya untuk penghuni yang sudah masuk.
import { Router } from "express";
import type { Pengguna } from "../data/akun.ts";
import { kamarSaya } from "../data/penghuni.ts";
import type { Db } from "../db/jenis.ts";
import { wajibPeran } from "./sesi.ts";

export function rutePenghuni(db: Db) {
  const rute = Router();
  rute.use(wajibPeran(db, "penghuni"));

  rute.get("/kamar", async (_req, res) => {
    res.json({ kamar: await kamarSaya(db, (res.locals.pengguna as Pengguna).id) });
  });

  return rute;
}
