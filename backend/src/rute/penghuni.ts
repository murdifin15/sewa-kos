// Semua alamat di sini hanya untuk penghuni yang sudah masuk.
import { Router } from "express";
import { z } from "zod";
import { hariIniJakarta } from "../aturan/tanggal.ts";
import type { Pengguna } from "../data/akun.ts";
import { kamarSaya, setujuiKontrak } from "../data/penghuni.ts";
import { bayarTagihan, CARA_BAYAR, perbaruiTagihan, tagihanSaya } from "../data/tagihan.ts";
import type { Db } from "../db/jenis.ts";
import { wajibPeran } from "./sesi.ts";

const isiBayar = z.object({ cara: z.enum(CARA_BAYAR) });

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

  rute.get("/tagihan", async (_req, res) => {
    const hariIni = hariIniJakarta();
    await perbaruiTagihan(db, hariIni);
    res.json(await tagihanSaya(db, (res.locals.pengguna as Pengguna).id, hariIni));
  });

  rute.post("/tagihan/:id/bayar", async (req, res) => {
    const isi = isiBayar.safeParse(req.body);
    if (!isi.success) {
      res.status(400).json({ pesan: "Pilih cara bayar." });
      return;
    }
    const id = z.coerce.number().int().positive().safeParse(req.params.id).data ?? 0;
    if (await bayarTagihan(db, (res.locals.pengguna as Pengguna).id, id, isi.data.cara)) res.status(204).end();
    else res.status(409).json({ pesan: "Tagihan ini tidak bisa dibayar. Muat ulang halaman." });
  });

  return rute;
}
