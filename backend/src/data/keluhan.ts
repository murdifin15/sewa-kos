// Laporan kerusakan. Penghuni hanya menyentuh miliknya sendiri, dicari lewat id dari sesi.
import { and, count, desc, eq, isNotNull, isNull, ne } from "drizzle-orm";
import type { Db } from "../db/jenis.ts";
import * as s from "../db/skema.ts";

export const JENIS_KELUHAN = s.jenisKeluhan.enumValues;
/** Supaya satu penghuni tidak membanjiri daftar pemilik. */
export const BATAS_BELUM_SELESAI = 5;

type Jenis = (typeof JENIS_KELUHAN)[number];

const kamarDihuni = (penggunaId: number) =>
  and(eq(s.hunian.penggunaId, penggunaId), isNull(s.hunian.tanggalKeluar), isNotNull(s.hunian.kontrakDisetujuiPada));

const KOLOM = {
  id: s.keluhan.id,
  jenis: s.keluhan.jenis,
  keterangan: s.keluhan.keterangan,
  status: s.keluhan.status,
  teknisi: s.keluhan.teknisi,
  dibuatPada: s.keluhan.dibuatPada,
};

export function keluhanSaya(db: Db, penggunaId: number) {
  return db
    .select(KOLOM)
    .from(s.keluhan)
    .innerJoin(s.hunian, eq(s.keluhan.hunianId, s.hunian.id))
    .where(kamarDihuni(penggunaId))
    .orderBy(desc(s.keluhan.id))
    .limit(20);
}

export async function buatKeluhan(
  db: Db,
  penggunaId: number,
  isi: { jenis: Jenis; keterangan: string },
): Promise<"dibuat" | "tanpa-kamar" | "terlalu-banyak"> {
  return db.transaction(async (tx) => {
    // Baris hunian dikunci supaya kiriman serentak dihitung bergantian.
    const [hunian] = await tx.select({ id: s.hunian.id }).from(s.hunian).where(kamarDihuni(penggunaId)).for("update");
    if (!hunian) return "tanpa-kamar";

    const [belum] = await tx
      .select({ jumlah: count() })
      .from(s.keluhan)
      .where(and(eq(s.keluhan.hunianId, hunian.id), ne(s.keluhan.status, "selesai")));
    if (belum!.jumlah >= BATAS_BELUM_SELESAI) return "terlalu-banyak";

    await tx.insert(s.keluhan).values({ hunianId: hunian.id, ...isi });
    return "dibuat";
  });
}

/** Untuk pemilik. Urutannya menurut waktu lapor, jadi baris tidak berpindah saat statusnya diubah. */
export function daftarKeluhan(db: Db) {
  return db
    .select({ ...KOLOM, nomor: s.kamar.nomor, nama: s.pengguna.nama })
    .from(s.keluhan)
    .innerJoin(s.hunian, eq(s.keluhan.hunianId, s.hunian.id))
    .innerJoin(s.kamar, eq(s.hunian.kamarId, s.kamar.id))
    .innerJoin(s.pengguna, eq(s.hunian.penggunaId, s.pengguna.id))
    .orderBy(desc(s.keluhan.id))
    .limit(30);
}

export type Tindakan = { status: "dikerjakan"; teknisi: string } | { status: "selesai" };

/** Hanya maju: baru, dikerjakan, selesai. */
export async function ubahKeluhan(db: Db, id: number, tindakan: Tindakan): Promise<boolean> {
  const asal = tindakan.status === "dikerjakan" ? "baru" : "dikerjakan";
  const baris = await db
    .update(s.keluhan)
    .set(tindakan)
    .where(and(eq(s.keluhan.id, id), eq(s.keluhan.status, asal)))
    .returning({ id: s.keluhan.id });
  return baris.length > 0;
}
