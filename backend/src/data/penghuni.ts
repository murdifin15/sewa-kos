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
      uangMuka: s.hunian.uangMuka,
      kontrakDisetujuiPada: s.hunian.kontrakDisetujuiPada,
    })
    .from(s.hunian)
    .innerJoin(s.kamar, eq(s.hunian.kamarId, s.kamar.id))
    .innerJoin(s.tipeKamar, eq(s.kamar.tipeId, s.tipeKamar.id))
    .where(and(eq(s.hunian.penggunaId, penggunaId), isNull(s.hunian.tanggalKeluar)));
  return baris ?? null;
}

export async function setujuiKontrak(db: Db, penggunaId: number): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [hunian] = await tx
      .update(s.hunian)
      .set({ kontrakDisetujuiPada: new Date() })
      .where(
        and(eq(s.hunian.penggunaId, penggunaId), isNull(s.hunian.tanggalKeluar), isNull(s.hunian.kontrakDisetujuiPada)),
      )
      .returning({ pesananId: s.hunian.pesananId });
    if (!hunian) return false;
    if (hunian.pesananId) {
      await tx.update(s.pesanan).set({ status: "jadi" }).where(eq(s.pesanan.id, hunian.pesananId));
    }
    return true;
  });
}
