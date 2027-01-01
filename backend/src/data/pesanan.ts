// Pemesanan kamar, dari uang muka sampai akun penghuni.
import { randomInt } from "node:crypto";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { UANG_MUKA } from "../aturan/booking.ts";
import { acakSandi } from "../aturan/sandi.ts";
import type { Db } from "../db/jenis.ts";
import * as s from "../db/skema.ts";

const AKTIF = ["baru", "diterima"] as const;

export type IsiPesanan = { nomor: string; tanggalMasuk: string; nama: string; telepon: string };

// Kode kesalahan PostgreSQL untuk nilai yang harus unik.
const bentrok = (err: unknown) => {
  const e = err as { code?: string; cause?: { code?: string } };
  return (e.cause?.code ?? e.code) === "23505";
};

export async function buatPesanan(db: Db, isi: IsiPesanan): Promise<"dibuat" | "tidak-ada" | "sudah-diambil"> {
  try {
    return await db.transaction(async (tx) => {
      // Baris kamar dikunci supaya dua pemesan diperiksa bergantian.
      const [kamar] = await tx.select().from(s.kamar).where(eq(s.kamar.nomor, isi.nomor)).for("update");
      if (!kamar) return "tidak-ada";

      const [dihuni] = await tx
        .select({ id: s.hunian.id })
        .from(s.hunian)
        .where(and(eq(s.hunian.kamarId, kamar.id), isNull(s.hunian.tanggalKeluar)));
      const [dipesan] = await tx
        .select({ id: s.pesanan.id })
        .from(s.pesanan)
        .where(and(eq(s.pesanan.kamarId, kamar.id), inArray(s.pesanan.status, [...AKTIF])));
      if (dihuni || dipesan) return "sudah-diambil";

      await tx.insert(s.pesanan).values({
        kamarId: kamar.id,
        nama: isi.nama,
        telepon: isi.telepon,
        tanggalMasuk: isi.tanggalMasuk,
        uangMuka: UANG_MUKA,
      });
      return "dibuat";
    });
  } catch (err) {
    // Penjaga terakhir: indeks unik di database.
    if (bentrok(err)) return "sudah-diambil";
    throw err;
  }
}

/** Untuk pemilik. Yang sudah jadi penghuni tidak ditampilkan lagi. */
export function daftarPesanan(db: Db) {
  return db
    .select({
      id: s.pesanan.id,
      nomor: s.kamar.nomor,
      nama: s.pesanan.nama,
      telepon: s.pesanan.telepon,
      tanggalMasuk: s.pesanan.tanggalMasuk,
      uangMuka: s.pesanan.uangMuka,
      status: s.pesanan.status,
    })
    .from(s.pesanan)
    .innerJoin(s.kamar, eq(s.pesanan.kamarId, s.kamar.id))
    .where(inArray(s.pesanan.status, [...AKTIF, "ditolak"]))
    .orderBy(desc(s.pesanan.id))
    .limit(20);
}

const pinBaru6Angka = () => String(randomInt(1_000_000)).padStart(6, "0");

export type Akun = { namaPengguna: string; pin: string };

/** Membuat akun penghuni dan kontrak. PIN hanya dikembalikan di sini, tidak pernah disimpan apa adanya. */
export async function terimaPesanan(db: Db, id: number): Promise<Akun | null> {
  const pin = pinBaru6Angka();
  const sandiAcak = await acakSandi(pin);

  return db.transaction(async (tx) => {
    const [pesanan] = await tx.select().from(s.pesanan).where(eq(s.pesanan.id, id)).for("update");
    if (!pesanan || pesanan.status !== "baru") return null;

    const [kamar] = await tx
      .select({ id: s.kamar.id, nomor: s.kamar.nomor, harga: s.tipeKamar.harga })
      .from(s.kamar)
      .innerJoin(s.tipeKamar, eq(s.kamar.tipeId, s.tipeKamar.id))
      .where(eq(s.kamar.id, pesanan.kamarId));

    let namaPengguna = `kamar${kamar!.nomor}`;
    for (let n = 2; (await tx.select().from(s.pengguna).where(eq(s.pengguna.namaPengguna, namaPengguna))).length; n++) {
      namaPengguna = `kamar${kamar!.nomor}-${n}`;
    }
    const [pengguna] = await tx
      .insert(s.pengguna)
      .values({ namaPengguna, nama: pesanan.nama, peran: "penghuni", sandiAcak })
      .returning();
    await tx.insert(s.hunian).values({
      kamarId: kamar!.id,
      penggunaId: pengguna!.id,
      pesananId: pesanan.id,
      tanggalMasuk: pesanan.tanggalMasuk,
      hargaSewa: kamar!.harga,
      uangMuka: pesanan.uangMuka,
    });
    await tx.update(s.pesanan).set({ status: "diterima" }).where(eq(s.pesanan.id, id));
    return { namaPengguna, pin };
  });
}

/** Ditolak berarti uang muka dikembalikan (simulasi) dan kamar tersedia lagi. */
export async function tolakPesanan(db: Db, id: number): Promise<boolean> {
  const baris = await db
    .update(s.pesanan)
    .set({ status: "ditolak" })
    .where(and(eq(s.pesanan.id, id), eq(s.pesanan.status, "baru")))
    .returning({ id: s.pesanan.id });
  return baris.length > 0;
}

/** Bila PIN hilang sebelum kontrak disetujui. */
export async function gantiPin(db: Db, id: number): Promise<Akun | null> {
  const [baris] = await db
    .select({ penggunaId: s.pengguna.id, namaPengguna: s.pengguna.namaPengguna })
    .from(s.pesanan)
    .innerJoin(s.hunian, eq(s.hunian.pesananId, s.pesanan.id))
    .innerJoin(s.pengguna, eq(s.hunian.penggunaId, s.pengguna.id))
    .where(and(eq(s.pesanan.id, id), eq(s.pesanan.status, "diterima")));
  if (!baris) return null;

  const pin = pinBaru6Angka();
  await db.update(s.pengguna).set({ sandiAcak: await acakSandi(pin) }).where(eq(s.pengguna.id, baris.penggunaId));
  return { namaPengguna: baris.namaPengguna, pin };
}
