// Data milik satu penghuni. Selalu dicari lewat id dari sesi, bukan dari isian pengunjung.
import { and, eq, isNull } from "drizzle-orm";
import type { Db } from "../db/jenis.ts";
import * as s from "../db/skema.ts";

export async function kamarSaya(db: Db, penggunaId: number) {
  const [baris] = await db
    .select({
      nomor: s.kamar.nomor,
      tipe: s.tipeKamar.nama,
      harga: s.hunian.hargaSewa,
      ukuran: s.tipeKamar.ukuran,
      tanggalMasuk: s.hunian.tanggalMasuk,
    })
    .from(s.hunian)
    .innerJoin(s.kamar, eq(s.hunian.kamarId, s.kamar.id))
    .innerJoin(s.tipeKamar, eq(s.kamar.tipeId, s.tipeKamar.id))
    .where(and(eq(s.hunian.penggunaId, penggunaId), isNull(s.hunian.tanggalKeluar)));
  return baris ?? null;
}
