// Tugas sekali sehari: mengembalikan data contoh, lalu menerbitkan tagihan dan pengingat.
import { lt, sql } from "drizzle-orm";
import { isiContoh } from "../db/contoh.ts";
import type { Db } from "../db/jenis.ts";
import * as s from "../db/skema.ts";
import { perbaruiTagihan } from "./tagihan.ts";

/** Dalam satu transaksi: bila gagal di tengah, data lama tetap utuh. */
export async function kembalikanContoh(db: Db, hariIni: string): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`truncate table ${s.pengingat}, ${s.tagihan}, ${s.keluhan}, ${s.meteran}, ${s.hunian}, ${s.pesanan}, ${s.sesi}, ${s.pengguna}, ${s.kamar}, ${s.tipeKamar} restart identity`,
    );
    await tx.delete(s.percobaanMasuk).where(lt(s.percobaanMasuk.sampai, new Date()));
    await isiContoh(tx, hariIni);
  });
}

export async function tugasHarian(db: Db, hariIni: string): Promise<void> {
  await kembalikanContoh(db, hariIni);
  await perbaruiTagihan(db, hariIni);
}
