// Cookie sesi dan pemeriksaan peran. Semua pemeriksaan terjadi di server.
import type { Request, RequestHandler, Response } from "express";
import { penggunaDariToken, UMUR_SESI_MS, type Peran } from "../data/akun.ts";
import type { Db } from "../db/jenis.ts";

const NAMA = "sesi";

export function bacaToken(req: Request): string | undefined {
  for (const bagian of req.headers.cookie?.split(";") ?? []) {
    const [nama, nilai] = bagian.trim().split("=");
    if (nama === NAMA && nilai) return nilai;
  }
  return undefined;
}

const aturan = (req: Request) => ({
  httpOnly: true, // tidak bisa dibaca JavaScript
  sameSite: "lax" as const, // tidak ikut terkirim dari permintaan situs lain
  secure: req.secure || Boolean(process.env.VERCEL), // saat tayang hanya lewat HTTPS
  path: "/",
});

export function pasangCookie(req: Request, res: Response, token: string) {
  res.cookie(NAMA, token, { ...aturan(req), maxAge: UMUR_SESI_MS });
}

export function hapusCookie(req: Request, res: Response) {
  res.clearCookie(NAMA, aturan(req));
}

/** Menolak yang belum masuk (401) dan yang perannya lain (403). */
export function wajibPeran(db: Db, peran: Peran): RequestHandler {
  return async (req, res, next) => {
    const token = bacaToken(req);
    const pengguna = token ? await penggunaDariToken(db, token) : null;
    if (!pengguna) {
      res.status(401).json({ pesan: "Kamu belum masuk." });
      return;
    }
    if (pengguna.peran !== peran) {
      res.status(403).json({ pesan: `Halaman ini hanya untuk ${peran === "pemilik" ? "pemilik kos" : "penghuni"}.` });
      return;
    }
    res.locals.pengguna = pengguna;
    next();
  };
}
