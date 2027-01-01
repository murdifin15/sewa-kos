// Tagihan, meteran, pengingat, dan pembayaran simulasi.
import { and, asc, desc, eq, isNotNull, isNull, lt } from "drizzle-orm";
import {
  BATAS_KWH,
  hitungTagihan,
  periodeBerikutnya,
  statusTagihan,
  tanggalTerbit,
  waktunyaPengingat,
} from "../aturan/tagihan.ts";
import { jatuhTempo } from "../aturan/tanggal.ts";
import { bulan, rupiah, tanggal } from "../aturan/tulisan.ts";
import type { Db } from "../db/jenis.ts";
import * as s from "../db/skema.ts";

export const CARA_BAYAR = ["qris", "transfer", "dompet"] as const;
export type CaraBayar = (typeof CARA_BAYAR)[number];

/** Penghuni yang kontraknya sudah disetujui dan masih tinggal. */
function huniAktif(db: Db, penggunaId?: number) {
  return db
    .select({
      id: s.hunian.id,
      kamarId: s.hunian.kamarId,
      penggunaId: s.hunian.penggunaId,
      nomor: s.kamar.nomor,
      nama: s.pengguna.nama,
      tanggalMasuk: s.hunian.tanggalMasuk,
      hargaSewa: s.hunian.hargaSewa,
      uangMuka: s.hunian.uangMuka,
    })
    .from(s.hunian)
    .innerJoin(s.kamar, eq(s.hunian.kamarId, s.kamar.id))
    .innerJoin(s.pengguna, eq(s.hunian.penggunaId, s.pengguna.id))
    .where(
      and(
        isNull(s.hunian.tanggalKeluar),
        isNotNull(s.hunian.kontrakDisetujuiPada),
        penggunaId === undefined ? undefined : eq(s.hunian.penggunaId, penggunaId),
      ),
    )
    .orderBy(asc(s.kamar.nomor));
}

type Huni = Awaited<ReturnType<typeof huniAktif>>[number];

async function berikutnya(db: Db, h: Huni) {
  const [terakhir] = await db
    .select({ periode: s.tagihan.periode })
    .from(s.tagihan)
    .where(eq(s.tagihan.hunianId, h.id))
    .orderBy(desc(s.tagihan.periode))
    .limit(1);
  const periode = periodeBerikutnya(h.tanggalMasuk, terakhir?.periode ?? null);
  return { periode, pertama: !terakhir };
}

async function angkaMeteran(db: Db, kamarId: number, periode: string) {
  const [baris] = await db
    .select({ angka: s.meteran.angka })
    .from(s.meteran)
    .where(and(eq(s.meteran.kamarId, kamarId), eq(s.meteran.bulan, periode)));
  return baris?.angka ?? null;
}

/** Angka meteran terakhir sebelum bulan `periode`. */
async function angkaSebelum(db: Db, kamarId: number, periode: string) {
  const [baris] = await db
    .select({ angka: s.meteran.angka })
    .from(s.meteran)
    .where(and(eq(s.meteran.kamarId, kamarId), lt(s.meteran.bulan, periode)))
    .orderBy(desc(s.meteran.bulan))
    .limit(1);
  return baris?.angka ?? null;
}

/** Menerbitkan tagihan satu penghuni selama sudah waktunya dan meterannya sudah dicatat. */
async function terbitkan(db: Db, h: Huni, hariIni: string) {
  for (;;) {
    const { periode, pertama } = await berikutnya(db, h);
    if (tanggalTerbit(periode, h.tanggalMasuk) > hariIni) return;
    const angka = await angkaMeteran(db, h.kamarId, periode);
    if (angka === null) return;

    // Tagihan pertama belum ada pemakaian listriknya. Angkanya menjadi angka awal.
    const sebelum = pertama ? angka : ((await angkaSebelum(db, h.kamarId, periode)) ?? angka);
    await db
      .insert(s.tagihan)
      .values({
        hunianId: h.id,
        periode,
        jatuhTempo: jatuhTempo(periode, h.tanggalMasuk),
        ...hitungTagihan({ sewa: h.hargaSewa, kwh: angka - sebelum, uangMuka: pertama ? h.uangMuka : 0 }),
      })
      .onConflictDoNothing();
  }
}

async function buatPengingat(db: Db, hariIni: string) {
  const belum = await db
    .select({
      id: s.tagihan.id,
      periode: s.tagihan.periode,
      total: s.tagihan.total,
      jatuhTempo: s.tagihan.jatuhTempo,
      nama: s.pengguna.nama,
      nomor: s.kamar.nomor,
      pengingat: s.pengingat.id,
    })
    .from(s.tagihan)
    .innerJoin(s.hunian, eq(s.tagihan.hunianId, s.hunian.id))
    .innerJoin(s.pengguna, eq(s.hunian.penggunaId, s.pengguna.id))
    .innerJoin(s.kamar, eq(s.hunian.kamarId, s.kamar.id))
    .leftJoin(s.pengingat, eq(s.pengingat.tagihanId, s.tagihan.id))
    .where(eq(s.tagihan.status, "belum"));

  for (const t of belum) {
    if (t.pengingat !== null || !waktunyaPengingat(t.jatuhTempo, hariIni)) continue;
    const pesan =
      `Halo ${t.nama}, tagihan kamar ${t.nomor} untuk ${bulan(t.periode)} sebesar ${rupiah(t.total)}, ` +
      `jatuh tempo ${tanggal(t.jatuhTempo)}. Bayar lewat halaman penghuni, ya.`;
    await db.insert(s.pengingat).values({ tagihanId: t.id, pesan }).onConflictDoNothing();
  }
}

/** Aman diulang. Dipanggil saat halaman dibuka, dan nanti oleh tugas harian. */
export async function perbaruiTagihan(db: Db, hariIni: string): Promise<void> {
  for (const h of await huniAktif(db)) await terbitkan(db, h, hariIni);
  await buatPengingat(db, hariIni);
}

function daftar(db: Db, penggunaId?: number) {
  return db
    .select({
      id: s.tagihan.id,
      nomor: s.kamar.nomor,
      nama: s.pengguna.nama,
      periode: s.tagihan.periode,
      sewa: s.tagihan.sewa,
      kwh: s.tagihan.kwh,
      listrik: s.tagihan.listrik,
      potonganUangMuka: s.tagihan.potonganUangMuka,
      total: s.tagihan.total,
      jatuhTempo: s.tagihan.jatuhTempo,
      status: s.tagihan.status,
      dibayarPada: s.tagihan.dibayarPada,
      caraBayar: s.tagihan.caraBayar,
      pengingat: s.pengingat.pesan,
    })
    .from(s.tagihan)
    .innerJoin(s.hunian, eq(s.tagihan.hunianId, s.hunian.id))
    .innerJoin(s.pengguna, eq(s.hunian.penggunaId, s.pengguna.id))
    .innerJoin(s.kamar, eq(s.hunian.kamarId, s.kamar.id))
    .leftJoin(s.pengingat, eq(s.pengingat.tagihanId, s.tagihan.id))
    .where(
      and(isNull(s.hunian.tanggalKeluar), penggunaId === undefined ? undefined : eq(s.hunian.penggunaId, penggunaId)),
    )
    .orderBy(desc(s.tagihan.periode), asc(s.kamar.nomor));
}

type Baris = Awaited<ReturnType<typeof daftar>>[number];

const tampil = (t: Baris, hariIni: string) => ({
  ...t,
  status: statusTagihan(t.status === "lunas", t.jatuhTempo, hariIni),
  pengingat: t.status === "lunas" ? null : t.pengingat,
});

/** Tagihan milik satu penghuni, dan kapan yang berikutnya terbit. */
export async function tagihanSaya(db: Db, penggunaId: number, hariIni: string) {
  const [h] = await huniAktif(db, penggunaId);
  let menunggu = null;
  if (h) {
    const { periode } = await berikutnya(db, h);
    const terbit = tanggalTerbit(periode, h.tanggalMasuk);
    // Bila sudah waktunya tetapi belum terbit, berarti meterannya belum dicatat.
    menunggu = { periode, terbit, menungguMeteran: terbit <= hariIni };
  }
  return { tagihan: (await daftar(db, penggunaId)).map((t) => tampil(t, hariIni)), menunggu };
}

/** Untuk pemilik: semua tagihan, dan meteran untuk tagihan berikutnya tiap kamar. */
export async function tagihanPemilik(db: Db, hariIni: string) {
  const meteran = [];
  for (const h of await huniAktif(db)) {
    const { periode, pertama } = await berikutnya(db, h);
    meteran.push({
      nomor: h.nomor,
      nama: h.nama,
      periode,
      pertama,
      terbit: tanggalTerbit(periode, h.tanggalMasuk),
      angkaSebelumnya: await angkaSebelum(db, h.kamarId, periode),
      angka: await angkaMeteran(db, h.kamarId, periode), // null berarti belum dicatat
    });
  }
  return { tagihan: (await daftar(db)).map((t) => tampil(t, hariIni)), meteran };
}

export type HasilMeteran = "dicatat" | "berubah" | "lebih-kecil" | "terlalu-besar";

export async function catatMeteran(
  db: Db,
  isi: { nomor: string; periode: string; angka: number },
  hariIni: string,
): Promise<HasilMeteran> {
  const h = (await huniAktif(db)).find((x) => x.nomor === isi.nomor);
  if (!h || (await berikutnya(db, h)).periode !== isi.periode) return "berubah";

  const sebelum = await angkaSebelum(db, h.kamarId, isi.periode);
  if (sebelum !== null && isi.angka < sebelum) return "lebih-kecil";
  if (sebelum !== null && isi.angka - sebelum > BATAS_KWH) return "terlalu-besar";

  const baris = await db
    .insert(s.meteran)
    .values({ kamarId: h.kamarId, bulan: isi.periode, angka: isi.angka })
    .onConflictDoNothing()
    .returning({ id: s.meteran.id });
  if (!baris.length) return "berubah";
  await perbaruiTagihan(db, hariIni);
  return "dicatat";
}

/** Hanya tagihan milik penghuni itu sendiri, dan hanya sekali. */
export async function bayarTagihan(db: Db, penggunaId: number, id: number, cara: CaraBayar): Promise<boolean> {
  const [milik] = await db
    .select({ id: s.tagihan.id })
    .from(s.tagihan)
    .innerJoin(s.hunian, eq(s.tagihan.hunianId, s.hunian.id))
    .where(and(eq(s.tagihan.id, id), eq(s.hunian.penggunaId, penggunaId)));
  if (!milik) return false;

  const baris = await db
    .update(s.tagihan)
    .set({ status: "lunas", dibayarPada: new Date(), caraBayar: cara })
    .where(and(eq(s.tagihan.id, id), eq(s.tagihan.status, "belum")))
    .returning({ id: s.tagihan.id });
  return baris.length > 0;
}
