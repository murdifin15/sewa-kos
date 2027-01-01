// Data karangan. Tanggalnya dihitung dari hari ini, supaya contohnya selalu terlihat baru.
import { randomBytes } from "node:crypto";
import { UANG_MUKA } from "../aturan/booking.ts";
import { acakSandi } from "../aturan/sandi.ts";
import { hitungTagihan } from "../aturan/tagihan.ts";
import { awalBulan, jatuhTempo, tambahHari } from "../aturan/tanggal.ts";
import type { Db } from "./jenis.ts";
import * as s from "./skema.ts";

const TIPE = [
  {
    kode: "standar",
    nama: "Standar",
    harga: 700_000,
    ukuran: "3 x 3 m",
    fasilitas: ["Kipas angin", "Kasur dan lemari", "Meja belajar", "Kamar mandi di luar"],
  },
  {
    kode: "nyaman",
    nama: "Nyaman",
    harga: 1_200_000,
    ukuran: "3 x 4 m",
    fasilitas: ["AC", "Kasur dan lemari", "Meja belajar", "Kamar mandi di dalam"],
  },
];

const NYAMAN = new Set(["04", "05", "06", "10", "11", "12"]);

// Penghuni contoh: jatuh tempo dihitung dari hari ini (`geser` hari), kWh bulan itu, sudah lunas.
// Dengan begitu selalu ada yang terlambat (Bayu) dan yang hampir jatuh tempo (Dimas, akun "Coba").
const PENGHUNI = [
  { nomor: "01", nama: "Rani", geser: -12, kwh: 38, lunas: true },
  { nomor: "02", nama: "Dimas", geser: 2, kwh: 45, lunas: false },
  { nomor: "04", nama: "Sekar", geser: -8, kwh: 62, lunas: true },
  { nomor: "05", nama: "Bayu", geser: -3, kwh: 57, lunas: false },
  { nomor: "07", nama: "Nadia", geser: -1, kwh: 33, lunas: true },
  { nomor: "08", nama: "Fajar", geser: 6, kwh: 41, lunas: false },
  { nomor: "10", nama: "Wulan", geser: 4, kwh: 70, lunas: true },
];

/** Jatuh tempo contoh. Selalu tanggal 1 sampai 28, karena 29 sampai 31 tidak dipakai. */
export function tempoContoh(hariIni: string, geser: number): string {
  const sasaran = tambahHari(hariIni, geser);
  if (Number(sasaran.slice(8)) <= 28) return sasaran;
  const ke28 = `${sasaran.slice(0, 8)}28`;
  // Yang belum jatuh tempo tidak boleh mundur sampai lewat.
  return geser < 0 || ke28 >= hariIni ? ke28 : awalBulan(sasaran, 1);
}

export async function isiContoh(db: Db, hariIni: string): Promise<void> {
  const tipe = await db.insert(s.tipeKamar).values(TIPE).returning();
  const idTipe = new Map(tipe.map((t) => [t.kode, t.id]));

  const daftarKamar = await db
    .insert(s.kamar)
    .values(
      Array.from({ length: 12 }, (_, i) => {
        const nomor = String(i + 1).padStart(2, "0");
        return { nomor, lantai: i < 6 ? 1 : 2, tipeId: idTipe.get(NYAMAN.has(nomor) ? "nyaman" : "standar")! };
      }),
    )
    .returning();
  const perNomor = new Map(daftarKamar.map((k) => [k.nomor, k]));

  // Akun contoh dimasuki lewat tombol "Coba sebagai", jadi sandinya acak dan tidak dicatat.
  const akun = async (namaPengguna: string, nama: string, peran: "pemilik" | "penghuni") => {
    const [baris] = await db
      .insert(s.pengguna)
      .values({ namaPengguna, nama, peran, sandiAcak: await acakSandi(randomBytes(24).toString("hex")) })
      .returning();
    return baris!;
  };
  await akun("pemilik", "Ibu Kenari", "pemilik");

  for (const p of PENGHUNI) {
    const kamar = perNomor.get(p.nomor)!;
    const harga = TIPE.find((t) => idTipe.get(t.kode) === kamar.tipeId)!.harga;
    const penghuni = await akun(`kamar${p.nomor}`, p.nama, "penghuni");
    const tempo = tempoContoh(hariIni, p.geser);
    const periode = awalBulan(tempo);
    const tanggalMasuk = `${awalBulan(periode, -3).slice(0, 8)}${tempo.slice(8)}`;
    const [hunian] = await db
      .insert(s.hunian)
      .values({
        kamarId: kamar.id,
        penggunaId: penghuni.id,
        tanggalMasuk,
        hargaSewa: harga,
        kontrakDisetujuiPada: new Date(`${tanggalMasuk}T10:00:00+07:00`),
      })
      .returning();

    const meterLalu = 1000 + Number(p.nomor) * 100;
    await db.insert(s.meteran).values([
      { kamarId: kamar.id, bulan: awalBulan(periode, -1), angka: meterLalu },
      { kamarId: kamar.id, bulan: periode, angka: meterLalu + p.kwh },
    ]);

    await db.insert(s.tagihan).values({
      hunianId: hunian!.id,
      periode,
      ...hitungTagihan({ sewa: harga, kwh: p.kwh, uangMuka: 0 }),
      jatuhTempo: jatuhTempo(periode, tanggalMasuk),
      status: p.lunas ? "lunas" : "belum",
      // Yang dibayar sebelum jatuh tempo tidak boleh tercatat di masa depan.
      dibayarPada: p.lunas ? new Date(`${tempo < hariIni ? tempo : hariIni}T09:00:00+07:00`) : null,
      caraBayar: p.lunas ? "transfer" : null,
    });

    if (p.nomor === "05") {
      await db.insert(s.keluhan).values({
        hunianId: hunian!.id,
        jenis: "ac",
        keterangan: "AC menyala tetapi tidak dingin.",
      });
    }
    if (p.nomor === "02") {
      await db.insert(s.keluhan).values({
        hunianId: hunian!.id,
        jenis: "air",
        keterangan: "Keran di kamar mandi menetes terus.",
        status: "dikerjakan",
        teknisi: "Pak Harun",
      });
    }
  }

  await db.insert(s.pesanan).values({
    kamarId: perNomor.get("09")!.id,
    nama: "Laras",
    telepon: "0800-0000-0000", // karangan, bukan nomor orang
    tanggalMasuk: awalBulan(hariIni, 1),
    uangMuka: UANG_MUKA,
    dibuatPada: new Date(`${hariIni}T08:00:00+07:00`),
  });
}

/** Mengisi sekali saja. Dalam satu transaksi, supaya tidak pernah terisi setengah. */
export async function isiBilaKosong(db: Db, hariIni: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    if ((await tx.select().from(s.kamar).limit(1)).length > 0) return false;
    await isiContoh(tx, hariIni);
    return true;
  });
}
