// Daftar kamar untuk umum. Nama penghuni dan pemesan sengaja tidak ikut.
import { eq, inArray, isNull } from "drizzle-orm";
import { statusKamar, type StatusKamar } from "../aturan/status.ts";
import type { Db } from "../db/jenis.ts";
import * as s from "../db/skema.ts";

export type KamarUmum = {
  nomor: string;
  lantai: number;
  status: StatusKamar;
  tipe: { kode: string; nama: string; harga: number; ukuran: string; fasilitas: string[] };
};

export async function daftarKamar(db: Db): Promise<KamarUmum[]> {
  const [baris, hunian, pesanan] = await Promise.all([
    db.select().from(s.kamar).innerJoin(s.tipeKamar, eq(s.kamar.tipeId, s.tipeKamar.id)).orderBy(s.kamar.nomor),
    db
      .select({ kamarId: s.hunian.kamarId, disetujui: s.hunian.kontrakDisetujuiPada })
      .from(s.hunian)
      .where(isNull(s.hunian.tanggalKeluar)),
    db
      .select({ kamarId: s.pesanan.kamarId })
      .from(s.pesanan)
      .where(inArray(s.pesanan.status, ["baru", "diterima"])),
  ]);

  const dihuni = new Map(hunian.map((h) => [h.kamarId, { kontrakDisetujui: h.disetujui !== null }]));
  const dipesan = new Set(pesanan.map((p) => p.kamarId));

  return baris.map(({ kamar, tipe_kamar: tipe }) => ({
    nomor: kamar.nomor,
    lantai: kamar.lantai,
    status: statusKamar({ hunian: dihuni.get(kamar.id) ?? null, pesananAktif: dipesan.has(kamar.id) }),
    tipe: {
      kode: tipe.kode,
      nama: tipe.nama,
      harga: tipe.harga,
      ukuran: tipe.ukuran,
      fasilitas: tipe.fasilitas,
    },
  }));
}
