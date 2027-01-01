// Alamat tugas harian. Hanya untuk Vercel Cron, yang membawa CRON_SECRET.
import { createHash, timingSafeEqual } from "node:crypto";
import { Router } from "express";
import { hariIniJakarta } from "../aturan/tanggal.ts";
import { tugasHarian } from "../data/tugas.ts";
import type { Db } from "../db/jenis.ts";

const acak = (teks: string) => createHash("sha256").update(teks).digest();

/** Tanpa kunci yang cukup panjang, semua permintaan ditolak. */
function diizinkan(kepala: string | undefined, kunci: string | undefined): boolean {
  if (!kunci || kunci.length < 16 || !kepala) return false;
  // Dibandingkan dalam waktu yang sama, berapa pun huruf yang benar.
  return timingSafeEqual(acak(kepala), acak(`Bearer ${kunci}`));
}

export function ruteTugas(db: Db, kunci: string | undefined) {
  const rute = Router();

  rute.get("/tugas-harian", async (req, res) => {
    if (!diizinkan(req.get("authorization"), kunci)) {
      res.status(401).json({ pesan: "Tidak diizinkan." });
      return;
    }
    await tugasHarian(db, hariIniJakarta());
    console.log("Tugas harian selesai: data contoh dikembalikan.");
    res.json({ selesai: true });
  });

  return rute;
}
