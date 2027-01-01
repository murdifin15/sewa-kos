// Akun, sesi, dan batas percobaan masuk.
import { createHash, randomBytes } from "node:crypto";
import { eq, lt, sql } from "drizzle-orm";
import { acakSandi, cocokSandi } from "../aturan/sandi.ts";
import type { Db } from "../db/jenis.ts";
import * as s from "../db/skema.ts";

export type Peran = "pemilik" | "penghuni";
export type Pengguna = { id: number; nama: string; peran: Peran };

export const UMUR_SESI_MS = 24 * 60 * 60 * 1000;
export const BATAS_PERCOBAAN = 5;
const JEDA_MENIT = 15;

// Yang disimpan hanya hasil acaknya. Isi database saja tidak cukup untuk memakai sesi orang.
const acak = (teks: string) => createHash("sha256").update(teks).digest("hex");

export async function buatSesi(db: Db, penggunaId: number): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db.delete(s.sesi).where(lt(s.sesi.kedaluwarsa, new Date()));
  await db.insert(s.sesi).values({ id: acak(token), penggunaId, kedaluwarsa: new Date(Date.now() + UMUR_SESI_MS) });
  return token;
}

export async function penggunaDariToken(db: Db, token: string): Promise<Pengguna | null> {
  const [baris] = await db
    .select({ id: s.pengguna.id, nama: s.pengguna.nama, peran: s.pengguna.peran, kedaluwarsa: s.sesi.kedaluwarsa })
    .from(s.sesi)
    .innerJoin(s.pengguna, eq(s.sesi.penggunaId, s.pengguna.id))
    .where(eq(s.sesi.id, acak(token)));
  if (!baris || baris.kedaluwarsa.getTime() < Date.now()) return null;
  return { id: baris.id, nama: baris.nama, peran: baris.peran };
}

export async function hapusSesi(db: Db, token: string): Promise<void> {
  await db.delete(s.sesi).where(eq(s.sesi.id, acak(token)));
}

export async function cariPengguna(db: Db, namaPengguna: string) {
  const [baris] = await db.select().from(s.pengguna).where(eq(s.pengguna.namaPengguna, namaPengguna));
  return baris;
}

// Dipakai saat nama pengguna tidak ada, supaya lama jawabannya sama dan nama tidak bisa ditebak.
const sandiKosong = acakSandi(randomBytes(16).toString("hex"));

export async function periksaSandi(db: Db, namaPengguna: string, sandi: string): Promise<Pengguna | null> {
  const baris = await cariPengguna(db, namaPengguna);
  const cocok = await cocokSandi(sandi, baris?.sandiAcak ?? (await sandiKosong));
  return baris && cocok ? { id: baris.id, nama: baris.nama, peran: baris.peran } : null;
}

const kunciPercobaan = (alamat: string, namaPengguna: string) => acak(`${alamat}|${namaPengguna}`);

/** Mencatat dulu baru memeriksa, supaya percobaan serentak tetap terhitung. */
export async function bolehMencoba(db: Db, alamat: string, namaPengguna: string): Promise<boolean> {
  const nanti = sql`now() + make_interval(mins => ${JEDA_MENIT})`;
  const habis = sql`${s.percobaanMasuk.sampai} < now()`;
  const [baris] = await db
    .insert(s.percobaanMasuk)
    .values({ kunci: kunciPercobaan(alamat, namaPengguna), jumlah: 1, sampai: nanti })
    .onConflictDoUpdate({
      target: s.percobaanMasuk.kunci,
      set: {
        jumlah: sql`case when ${habis} then 1 else ${s.percobaanMasuk.jumlah} + 1 end`,
        sampai: sql`case when ${habis} then ${nanti} else ${s.percobaanMasuk.sampai} end`,
      },
    })
    .returning({ jumlah: s.percobaanMasuk.jumlah });
  return baris!.jumlah <= BATAS_PERCOBAAN;
}

export async function hapusPercobaan(db: Db, alamat: string, namaPengguna: string): Promise<void> {
  await db.delete(s.percobaanMasuk).where(eq(s.percobaanMasuk.kunci, kunciPercobaan(alamat, namaPengguna)));
}
