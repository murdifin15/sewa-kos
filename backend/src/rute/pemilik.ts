// Semua alamat di sini hanya untuk pemilik yang sudah masuk.
import { Router, type Request } from "express";
import { z } from "zod";
import { hariIniJakarta } from "../aturan/tanggal.ts";
import { daftarKamar } from "../data/kamar.ts";
import { daftarKeluhan, ubahKeluhan } from "../data/keluhan.ts";
import { daftarPesanan, gantiPin, terimaPesanan, tolakPesanan } from "../data/pesanan.ts";
import { catatMeteran, perbaruiTagihan, tagihanPemilik, type HasilMeteran } from "../data/tagihan.ts";
import type { Db } from "../db/jenis.ts";
import { wajibPeran } from "./sesi.ts";

const idPesanan = (req: Request) => z.coerce.number().int().positive().safeParse(req.params.id).data ?? 0;
const SUDAH_BERUBAH = { pesan: "Pesanan ini sudah berubah. Muat ulang halaman." };

const isiMeteran = z.object({
  nomor: z.string().regex(/^\d{2}$/),
  periode: z.iso.date(),
  angka: z.number().int().min(0).max(999_999),
});
const GAGAL_METERAN: Record<Exclude<HasilMeteran, "dicatat">, [number, string]> = {
  berubah: [409, "Meteran ini sudah dicatat. Muat ulang halaman."],
  "lebih-kecil": [400, "Angkanya lebih kecil dari meteran sebelumnya."],
  "terlalu-besar": [400, "Selisihnya terlalu besar. Periksa lagi angkanya."],
};

const tindakanKeluhan = z.discriminatedUnion("status", [
  z.object({ status: z.literal("dikerjakan"), teknisi: z.string().trim().min(1).max(40) }),
  z.object({ status: z.literal("selesai") }),
]);

export function rutePemilik(db: Db) {
  const rute = Router();
  rute.use(wajibPeran(db, "pemilik"));

  rute.get("/ringkasan", async (_req, res) => {
    const kamar = await daftarKamar(db);
    const jumlah = (status: string) => kamar.filter((k) => k.status === status).length;
    res.json({
      kamar: kamar.length,
      terisi: jumlah("terisi"),
      dipesan: jumlah("dipesan"),
      tersedia: jumlah("tersedia"),
    });
  });

  rute.get("/pesanan", async (_req, res) => {
    res.json(await daftarPesanan(db));
  });

  rute.post("/pesanan/:id/terima", async (req, res) => {
    const akun = await terimaPesanan(db, idPesanan(req));
    res.status(akun ? 200 : 409).json(akun ?? SUDAH_BERUBAH);
  });

  rute.post("/pesanan/:id/tolak", async (req, res) => {
    if (await tolakPesanan(db, idPesanan(req))) res.status(204).end();
    else res.status(409).json(SUDAH_BERUBAH);
  });

  rute.post("/pesanan/:id/pin", async (req, res) => {
    const akun = await gantiPin(db, idPesanan(req));
    res.status(akun ? 200 : 409).json(akun ?? SUDAH_BERUBAH);
  });

  rute.get("/tagihan", async (_req, res) => {
    const hariIni = hariIniJakarta();
    await perbaruiTagihan(db, hariIni);
    res.json(await tagihanPemilik(db, hariIni));
  });

  rute.post("/meteran", async (req, res) => {
    const isi = isiMeteran.safeParse(req.body);
    if (!isi.success) {
      res.status(400).json({ pesan: "Isi angka meteran dengan bilangan bulat." });
      return;
    }
    const hasil = await catatMeteran(db, isi.data, hariIniJakarta());
    if (hasil === "dicatat") res.status(204).end();
    else res.status(GAGAL_METERAN[hasil][0]).json({ pesan: GAGAL_METERAN[hasil][1] });
  });

  rute.get("/keluhan", async (_req, res) => {
    res.json(await daftarKeluhan(db));
  });

  rute.post("/keluhan/:id", async (req, res) => {
    const isi = tindakanKeluhan.safeParse(req.body);
    if (!isi.success) {
      res.status(400).json({ pesan: "Isi nama teknisi, paling panjang 40 huruf." });
      return;
    }
    const id = z.coerce.number().int().positive().safeParse(req.params.id).data ?? 0;
    if (await ubahKeluhan(db, id, isi.data)) res.status(204).end();
    else res.status(409).json({ pesan: "Laporan ini sudah berubah. Muat ulang halaman." });
  });

  return rute;
}
