// Semua alamat di sini hanya untuk penghuni yang sudah masuk.
import { Router } from "express";
import { z } from "zod";
import { hariIniJakarta } from "../aturan/tanggal.ts";
import type { Pengguna } from "../data/akun.ts";
import { buatKeluhan, JENIS_KELUHAN, keluhanSaya } from "../data/keluhan.ts";
import { kamarSaya, setujuiKontrak } from "../data/penghuni.ts";
import { bayarTagihan, CARA_BAYAR, perbaruiTagihan, tagihanSaya } from "../data/tagihan.ts";
import type { Db } from "../db/jenis.ts";
import { wajibPeran } from "./sesi.ts";

const isiBayar = z.object({ cara: z.enum(CARA_BAYAR) });

const isiKeluhan = z.object({ jenis: z.enum(JENIS_KELUHAN), keterangan: z.string().trim().min(1).max(200) });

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

  rute.get("/keluhan", async (_req, res) => {
    res.json(await keluhanSaya(db, (res.locals.pengguna as Pengguna).id));
  });

  rute.post("/keluhan", async (req, res) => {
    const isi = isiKeluhan.safeParse(req.body);
    if (!isi.success) {
      res.status(400).json({ pesan: "Pilih jenisnya dan tulis keterangan, paling panjang 200 huruf." });
      return;
    }
    const hasil = await buatKeluhan(db, (res.locals.pengguna as Pengguna).id, isi.data);
    if (hasil === "dibuat") res.status(201).json({});
    else if (hasil === "tanpa-kamar") res.status(409).json({ pesan: "Kamu belum menempati kamar." });
    else res.status(429).json({ pesan: "Masih ada 5 laporan yang belum selesai. Tunggu dikerjakan dulu." });
  });

  return rute;
}
