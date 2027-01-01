import express, { type ErrorRequestHandler } from "express";
import { z } from "zod";
import { daftarKamar } from "./data/kamar.ts";
import type { Db } from "./db/jenis.ts";
import { INFO_KOS } from "./info-kos.ts";

const nomorKamar = z.string().regex(/^\d{2}$/);

export function buatApp(db: Db) {
  const app = express();
  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    next();
  });

  app.get("/api/sehat", (_req, res) => {
    res.json({ sehat: true });
  });

  app.get("/api/kos", async (_req, res) => {
    const kamar = await daftarKamar(db);
    res.json({ ...INFO_KOS, hargaMulai: Math.min(...kamar.map((k) => k.tipe.harga)) });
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

  app.use("/api", (_req, res) => {
    res.status(404).json({ pesan: "Alamat tidak ditemukan." });
  });

  // Rincian kesalahan hanya dicatat di server, tidak dikirim ke pengunjung.
  const tangani: ErrorRequestHandler = (err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ pesan: "Server sedang bermasalah. Coba lagi sebentar." });
  };
  app.use(tangani);

  return app;
}
