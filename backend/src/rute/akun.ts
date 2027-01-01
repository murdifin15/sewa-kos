import { Router } from "express";
import { z } from "zod";
import * as akun from "../data/akun.ts";
import type { Db } from "../db/jenis.ts";
import { bacaToken, hapusCookie, pasangCookie } from "./sesi.ts";

// Akun contoh yang bisa dicoba tanpa sandi.
const AKUN_COBA = { pemilik: "pemilik", penghuni: "kamar02" } as const;

const isiMasuk = z.object({
  namaPengguna: z.string().trim().toLowerCase().min(1).max(40),
  sandi: z.string().min(1).max(100),
});
const isiCoba = z.object({ peran: z.enum(["pemilik", "penghuni"]) });

export function ruteAkun(db: Db) {
  const rute = Router();

  rute.get("/saya", async (req, res) => {
    const token = bacaToken(req);
    const pengguna = token ? await akun.penggunaDariToken(db, token) : null;
    res.json({ pengguna: pengguna && { nama: pengguna.nama, peran: pengguna.peran } });
  });

  rute.post("/masuk", async (req, res) => {
    const isi = isiMasuk.safeParse(req.body);
    if (!isi.success) {
      res.status(400).json({ pesan: "Isi nama pengguna dan PIN." });
      return;
    }
    const { namaPengguna, sandi } = isi.data;
    const alamat = req.ip ?? "";
    if (!(await akun.bolehMencoba(db, alamat, namaPengguna))) {
      res.status(429).json({ pesan: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." });
      return;
    }
    const pengguna = await akun.periksaSandi(db, namaPengguna, sandi);
    if (!pengguna) {
      res.status(401).json({ pesan: "Nama pengguna atau PIN salah." });
      return;
    }
    await akun.hapusPercobaan(db, alamat, namaPengguna);
    pasangCookie(req, res, await akun.buatSesi(db, pengguna.id));
    res.json({ nama: pengguna.nama, peran: pengguna.peran });
  });

  rute.post("/coba", async (req, res) => {
    const isi = isiCoba.safeParse(req.body);
    const pengguna = isi.success ? await akun.cariPengguna(db, AKUN_COBA[isi.data.peran]) : undefined;
    if (!pengguna) {
      res.status(400).json({ pesan: "Akun contoh tidak tersedia." });
      return;
    }
    pasangCookie(req, res, await akun.buatSesi(db, pengguna.id));
    res.json({ nama: pengguna.nama, peran: pengguna.peran });
  });

  rute.post("/keluar", async (req, res) => {
    const token = bacaToken(req);
    if (token) await akun.hapusSesi(db, token);
    hapusCookie(req, res);
    res.status(204).end();
  });

  return rute;
}
