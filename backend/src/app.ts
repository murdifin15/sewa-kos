import express, { type ErrorRequestHandler } from "express";
import { z } from "zod";
import { BATAS_HARI_MASUK, UANG_MUKA } from "./aturan/booking.ts";
import { hariIniJakarta, tambahHari } from "./aturan/tanggal.ts";
import { daftarKamar } from "./data/kamar.ts";
import type { Db } from "./db/jenis.ts";
import { INFO_KOS } from "./info-kos.ts";
import { ruteAkun } from "./rute/akun.ts";
import { rutePemilik } from "./rute/pemilik.ts";
import { rutePenghuni } from "./rute/penghuni.ts";
import { rutePesanan } from "./rute/pesanan.ts";
import { ruteTugas } from "./rute/tugas.ts";

const nomorKamar = z.string().regex(/^\d{2}$/);

export function buatApp(db: Db, kunciTugas?: string) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1); // di Vercel, alamat pengunjung dan HTTPS diteruskan lewat perantara
  app.use((_req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    next();
  });
  // Hanya JSON kecil yang diterima.
  app.use(express.json({ limit: "5kb" }));

  app.get("/api/sehat", (_req, res) => {
    res.json({ sehat: true });
  });

  app.get("/api/kos", async (_req, res) => {
    const kamar = await daftarKamar(db);
    const hariIni = hariIniJakarta();
    res.json({
      ...INFO_KOS,
      hargaMulai: Math.min(...kamar.map((k) => k.tipe.harga)),
      pemesanan: {
        uangMuka: UANG_MUKA,
        palingCepat: hariIni,
        palingLambat: tambahHari(hariIni, BATAS_HARI_MASUK),
      },
    });
  });

  app.get("/api/kamar", async (_req, res) => {
    res.json(await daftarKamar(db));
  });

  app.get("/api/kamar/:nomor", async (req, res) => {
    const nomor = nomorKamar.safeParse(req.params.nomor);
    const kamar = nomor.success ? (await daftarKamar(db)).find((k) => k.nomor === nomor.data) : undefined;
    if (!kamar) {
      res.status(404).json({ pesan: "Kamar tidak ditemukan." });
      return;
    }
    res.json(kamar);
  });

  // Jawaban yang bergantung pada siapa yang masuk tidak boleh disimpan di tengah jalan.
  app.use(["/api/saya", "/api/masuk", "/api/coba", "/api/keluar", "/api/pesanan", "/api/penghuni", "/api/pemilik", "/api/tugas-harian"], (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use("/api", ruteAkun(db));
  app.use("/api", rutePesanan(db));
  app.use("/api", ruteTugas(db, kunciTugas));
  app.use("/api/penghuni", rutePenghuni(db));
  app.use("/api/pemilik", rutePemilik(db));

  app.use("/api", (_req, res) => {
    res.status(404).json({ pesan: "Alamat tidak ditemukan." });
  });

  // Rincian kesalahan hanya dicatat di server, tidak dikirim ke pengunjung.
  const tangani: ErrorRequestHandler = (err, _req, res, _next) => {
    // Isian yang rusak atau terlalu besar adalah kesalahan pengirim, bukan server.
    const kode = (err as { status?: number }).status;
    if (kode && kode >= 400 && kode < 500) {
      res.status(kode).json({ pesan: "Isian tidak bisa dibaca." });
      return;
    }
    console.error(err);
    res.status(500).json({ pesan: "Server sedang bermasalah. Coba lagi sebentar." });
  };
  app.use(tangani);

  return app;
}
