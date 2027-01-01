// Ringkasan untuk halaman pemilik: status tiap kamar, yang perlu ditindak, dan pemasukan.
import { and, eq, gte, inArray, isNull, lt, ne } from "drizzle-orm";
import { awalBulan } from "../aturan/tanggal.ts";
import type { Db } from "../db/jenis.ts";
import * as s from "../db/skema.ts";
import { daftarKamar } from "./kamar.ts";
import { tagihanPemilik } from "./tagihan.ts";

/** Uang yang masuk selama bulan itu: tagihan yang dibayar, dan uang muka pesanan yang tidak ditolak. */
async function pemasukan(db: Db, hariIni: string) {
  const dari = new Date(`${awalBulan(hariIni)}T00:00:00+07:00`);
  const sampai = new Date(`${awalBulan(hariIni, 1)}T00:00:00+07:00`);

  const dibayar = await db
    .select({ jumlah: s.tagihan.total })
    .from(s.tagihan)
    .where(and(gte(s.tagihan.dibayarPada, dari), lt(s.tagihan.dibayarPada, sampai)));
  const dp = await db
    .select({ jumlah: s.pesanan.uangMuka })
    .from(s.pesanan)
    .where(and(gte(s.pesanan.dibuatPada, dari), lt(s.pesanan.dibuatPada, sampai), ne(s.pesanan.status, "ditolak")));

  const jumlah = (baris: { jumlah: number }[]) => baris.reduce((n, b) => n + b.jumlah, 0);
  return { tagihan: jumlah(dibayar), uangMuka: jumlah(dp) };
}

export async function pantauan(db: Db, hariIni: string) {
  const kamar = await daftarKamar(db);
  const { tagihan, meteran } = await tagihanPemilik(db, hariIni);
  const pesanan = await db
    .select({ nomor: s.kamar.nomor, nama: s.pesanan.nama, status: s.pesanan.status })
    .from(s.pesanan)
    .innerJoin(s.kamar, eq(s.pesanan.kamarId, s.kamar.id))
    .where(inArray(s.pesanan.status, ["baru", "diterima"]))
    .orderBy(s.kamar.nomor);
  const penghuni = await db
    .select({ nomor: s.kamar.nomor, nama: s.pengguna.nama })
    .from(s.hunian)
    .innerJoin(s.kamar, eq(s.hunian.kamarId, s.kamar.id))
    .innerJoin(s.pengguna, eq(s.hunian.penggunaId, s.pengguna.id))
    .where(isNull(s.hunian.tanggalKeluar));
  const keluhan = await db
    .select({ nomor: s.kamar.nomor, jenis: s.keluhan.jenis, status: s.keluhan.status })
    .from(s.keluhan)
    .innerJoin(s.hunian, eq(s.keluhan.hunianId, s.hunian.id))
    .innerJoin(s.kamar, eq(s.hunian.kamarId, s.kamar.id))
    .where(and(isNull(s.hunian.tanggalKeluar), ne(s.keluhan.status, "selesai")))
    .orderBy(s.kamar.nomor);

  const nama = new Map([...pesanan, ...penghuni].map((p) => [p.nomor, p.nama]));

  const ruang = kamar.map((k) => {
    // Daftarnya dari yang terbaru. Yang ditampilkan adalah yang paling mendesak.
    const milik = tagihan.filter((t) => t.nomor === k.nomor).reverse();
    const utama =
      milik.find((t) => t.status === "terlambat") ?? milik.find((t) => t.status === "belum") ?? milik.at(-1) ?? null;
    const laporan = keluhan.filter((x) => x.nomor === k.nomor);
    return {
      nomor: k.nomor,
      lantai: k.lantai,
      keadaan: k.status === "tersedia" ? ("kosong" as const) : k.status === "dipesan" ? k.status : (utama?.status ?? k.status),
      nama: nama.get(k.nomor) ?? null,
      tagihan: utama && {
        periode: utama.periode,
        total: utama.total,
        jatuhTempo: utama.jatuhTempo,
        status: utama.status,
      },
      keluhan: laporan.length,
      keluhanBaru: laporan.some((x) => x.status === "baru"),
    };
  });

  return {
    bulan: awalBulan(hariIni),
    pemasukan: await pemasukan(db, hariIni),
    terisi: kamar.filter((k) => k.status === "terisi").length,
    kamar: ruang,
    perlu: {
      pesanan: pesanan.filter((p) => p.status === "baru").map((p) => ({ nomor: p.nomor, nama: p.nama })),
      terlambat: tagihan
        .filter((t) => t.status === "terlambat")
        .map((t) => ({ nomor: t.nomor, nama: t.nama, periode: t.periode, total: t.total })),
      keluhan: keluhan.filter((k) => k.status === "baru").map((k) => ({ nomor: k.nomor, jenis: k.jenis })),
      // Hanya yang tagihannya sudah waktunya terbit.
      meteran: meteran
        .filter((m) => m.angka === null && m.terbit <= hariIni)
        .map((m) => ({ nomor: m.nomor, periode: m.periode })),
    },
  };
}
