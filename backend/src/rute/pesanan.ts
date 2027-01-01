// Pemesanan oleh pencari kos. Tidak perlu masuk.
import { Router } from "express";
import { z } from "zod";
import { BATAS_HARI_MASUK } from "../aturan/booking.ts";
import { hariIniJakarta, tambahHari } from "../aturan/tanggal.ts";
import { bolehMencoba } from "../data/akun.ts";
import { buatPesanan } from "../data/pesanan.ts";
import type { Db } from "../db/jenis.ts";

const isiPesanan = z.object({
  nomor: z.string().regex(/^\d{2}$/),
  tanggalMasuk: z.iso.date(),
  nama: z.string().trim().min(1).max(40),
  telepon: z.string().trim().regex(/^[0-9+\- ]{8,20}$/),
});

// Supaya satu pengunjung tidak menghabiskan semua kamar.
const BATAS_PESAN = 5;

export function rutePesanan(db: Db) {
  const rute = Router();

  rute.post("/pesanan", async (req, res) => {
    const isi = isiPesanan.safeParse(req.body);
    const hariIni = hariIniJakarta();
    const paling = tambahHari(hariIni, BATAS_HARI_MASUK);
    if (!isi.success || isi.data.tanggalMasuk < hariIni || isi.data.tanggalMasuk > paling) {
      res.status(400).json({ pesan: "Periksa lagi tanggal masuk, nama, dan nomor HP." });
      return;
    }
    if (!(await bolehMencoba(db, `pesan|${req.ip}`, BATAS_PESAN))) {
      res.status(429).json({ pesan: "Terlalu banyak pesanan. Coba lagi dalam 15 menit." });
      return;
    }

    const hasil = await buatPesanan(db, isi.data);
    if (hasil === "tidak-ada") {
      res.status(404).json({ pesan: "Kamar tidak ditemukan." });
    } else if (hasil === "sudah-diambil") {
      res.status(409).json({ pesan: "Kamar ini baru saja dipesan orang lain. Pilih kamar yang masih tersedia." });
    } else {
      res.status(201).json({ nomor: isi.data.nomor });
    }
  });

  return rute;
}
